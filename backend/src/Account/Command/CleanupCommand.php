<?php

declare(strict_types=1);

namespace App\Account\Command;

use App\Account\Entity\AccountSession;
use App\Account\Entity\LoginChallenge;
use Doctrine\ORM\EntityManagerInterface;
use Psr\Clock\ClockInterface;
use Symfony\Component\Console\Attribute\AsCommand;
use Symfony\Component\Console\Command\Command;
use Symfony\Component\Console\Style\SymfonyStyle;

#[AsCommand(name: 'app:cleanup', description: 'Entfernt abgelaufene Anmeldecodes und Sitzungen')]
final readonly class CleanupCommand
{
    public function __construct(
        private EntityManagerInterface $entityManager,
        private ClockInterface $clock,
    ) {
    }

    public function __invoke(SymfonyStyle $io): int
    {
        $now = $this->clock->now();
        $removed = 0;
        foreach ([LoginChallenge::class, AccountSession::class] as $entity) {
            $removed += $this->entityManager->createQuery(\sprintf('DELETE FROM %s entry WHERE entry.expiresAt < :now', $entity))
                ->setParameter('now', $now)
                ->execute();
        }
        $io->success(\sprintf('%d abgelaufene Einträge entfernt.', $removed));

        return Command::SUCCESS;
    }
}
