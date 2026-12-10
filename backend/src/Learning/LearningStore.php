<?php

declare(strict_types=1);

namespace App\Learning;

use App\Learning\Entity\LearningContributor;
use App\Learning\Entity\LearningSighting;
use App\Learning\Entity\LearningTerm;
use Doctrine\ORM\EntityManagerInterface;
use Psr\Clock\ClockInterface;
use Symfony\Component\DependencyInjection\Attribute\Autowire;
use Symfony\Component\Uid\Uuid;

final readonly class LearningStore
{
    public const int VISIBLE_FROM_DEVICES = 10;

    public function __construct(
        private EntityManagerInterface $entityManager,
        private ClockInterface $clock,
        #[Autowire(env: 'APP_SECRET')]
        private string $secret,
    ) {
    }

    /**
     * @param list<array{kind: string, text: string, label: string}> $terms
     */
    public function record(string $contributorId, array $terms, int $entries, int $walks, int $dogs, string $appVersion): void
    {
        $contributor = $this->hash($contributorId);
        $now = $this->clock->now();
        $this->entityManager->wrapInTransaction(function () use ($contributor, $terms, $entries, $walks, $dogs, $appVersion, $now): void {
            $this->removeSightings($contributor);
            $known = $this->entityManager->find(LearningContributor::class, $contributor);
            if (!$known instanceof LearningContributor) {
                $known = new LearningContributor($contributor, $now);
                $this->entityManager->persist($known);
            }
            $known->update($entries, $walks, $dogs, $appVersion, $now);
            $repository = $this->entityManager->getRepository(LearningTerm::class);
            $seen = [];
            foreach ($terms as $term) {
                $key = $term['kind'] . ':' . $term['text'];
                if (isset($seen[$key])) {
                    continue;
                }
                $seen[$key] = true;
                $stored = $repository->findOneBy(['kind' => $term['kind'], 'text' => $term['text']]);
                if (!$stored instanceof LearningTerm) {
                    $stored = new LearningTerm(Uuid::v7()->toRfc4122(), $term['kind'], $term['text'], $term['label'], $now);
                    $this->entityManager->persist($stored);
                    $this->entityManager->flush();
                }
                $this->entityManager->persist(new LearningSighting(Uuid::v7()->toRfc4122(), $stored, $contributor, $now));
            }
        });
    }

    public function forget(string $contributorId): void
    {
        $contributor = $this->hash($contributorId);
        $this->entityManager->wrapInTransaction(function () use ($contributor): void {
            $this->removeSightings($contributor);
            $this->entityManager->createQuery('DELETE FROM ' . LearningContributor::class . ' contributor WHERE contributor.contributor = :contributor')
                ->setParameter('contributor', $contributor)
                ->execute();
        });
    }

    /**
     * @return list<array{id: string, kind: string, text: string, label: string, devices: int, approved: bool, createdAt: string}>
     */
    public function visibleTerms(): array
    {
        return array_map(static fn (array $entry): array => $entry['term']->describe($entry['devices']), $this->termsOverThreshold());
    }

    /**
     * @return list<array{kind: string, text: string}>
     */
    public function approvedTerms(): array
    {
        $approved = array_filter($this->termsOverThreshold(), static fn (array $entry): bool => $entry['term']->isApproved());

        return array_values(array_map(static fn (array $entry): array => $entry['term']->suggestion(), $approved));
    }

    /**
     * @return list<array{term: LearningTerm, devices: int}>
     */
    private function termsOverThreshold(): array
    {
        /** @var list<array{term: string, devices: int|numeric-string}> $rows */
        $rows = $this->entityManager->createQuery('SELECT IDENTITY(sighting.term) AS term, COUNT(sighting.id) AS devices FROM ' . LearningSighting::class . ' sighting GROUP BY sighting.term HAVING COUNT(sighting.id) >= :threshold ORDER BY devices DESC')
            ->setParameter('threshold', self::VISIBLE_FROM_DEVICES)
            ->getArrayResult();
        $visible = [];
        foreach ($rows as $row) {
            $term = $this->entityManager->find(LearningTerm::class, $row['term']);
            if ($term instanceof LearningTerm) {
                $visible[] = ['term' => $term, 'devices' => (int) $row['devices']];
            }
        }

        return $visible;
    }

    public function contributorCount(): int
    {
        return $this->entityManager->getRepository(LearningContributor::class)->count();
    }

    public function setApproved(string $termId, bool $approved): bool
    {
        $term = $this->entityManager->find(LearningTerm::class, $termId);
        if (!$term instanceof LearningTerm) {
            return false;
        }
        $term->setApproved($approved);
        $this->entityManager->flush();

        return true;
    }

    public function setLabel(string $termId, string $label): bool
    {
        $term = $this->entityManager->find(LearningTerm::class, $termId);
        if (!$term instanceof LearningTerm) {
            return false;
        }
        $term->setLabel($label);
        $this->entityManager->flush();

        return true;
    }

    private function removeSightings(string $contributor): void
    {
        $this->entityManager->createQuery('DELETE FROM ' . LearningSighting::class . ' sighting WHERE sighting.contributor = :contributor')
            ->setParameter('contributor', $contributor)
            ->execute();
    }

    private function hash(string $contributorId): string
    {
        return hash_hmac('sha256', 'learning:' . $contributorId, $this->secret);
    }
}
