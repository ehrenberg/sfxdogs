<?php

declare(strict_types=1);

namespace App\Sync;

use App\Account\Entity\Account;
use App\Shared\Http\JsonBody;
use App\Shared\Problem\ProblemException;
use App\Sync\Entity\SyncRecord;
use Doctrine\DBAL\LockMode;
use Doctrine\ORM\EntityManagerInterface;
use Psr\Clock\ClockInterface;
use Symfony\Component\HttpFoundation\Response;

final readonly class SyncStore
{
    public const int PAGE_SIZE = 200;
    private const int MAX_PAYLOAD_LENGTH = 400_000;
    private const string TABLE_PATTERN = '/^[A-Za-z]{1,40}$/';
    private const string ID_PATTERN = '/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/';
    private const string TIME_PATTERN = '/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/';
    private const string TIME_FORMAT = 'Y-m-d\TH:i:s.v\Z';

    public function __construct(
        private EntityManagerInterface $entityManager,
        private ClockInterface $clock,
    ) {
    }

    /**
     * @param list<JsonBody> $records
     *
     * @return array{rev: int, accepted: list<string>, rejected: list<string>}
     */
    public function push(Account $account, array $records): array
    {
        $now = $this->clock->now()->setTimezone(new \DateTimeZone('UTC'))->format(self::TIME_FORMAT);
        $incoming = array_map(fn (JsonBody $record): array => $this->read($record, $now), $records);

        return $this->entityManager->wrapInTransaction(function () use ($account, $incoming): array {
            $this->entityManager->lock($account, LockMode::PESSIMISTIC_WRITE);
            $this->entityManager->refresh($account);
            $repository = $this->entityManager->getRepository(SyncRecord::class);
            $accepted = [];
            $rejected = [];

            foreach ($incoming as $record) {
                $stored = $repository->find([
                    'account' => $account->id(),
                    'tableName' => $record['table'],
                    'recordId' => $record['id'],
                ]);

                if (null === $stored) {
                    $this->entityManager->persist(new SyncRecord(
                        $account,
                        $record['table'],
                        $record['id'],
                        $account->nextSyncRev(),
                        $record['updatedAt'],
                        $record['deviceId'],
                        $record['deleted'],
                        $record['payload'],
                    ));
                    $accepted[] = $record['id'];
                } elseif ($stored->isOlderThan($record['updatedAt'], $record['deviceId'])) {
                    $stored->replace($account->nextSyncRev(), $record['updatedAt'], $record['deviceId'], $record['deleted'], $record['payload']);
                    $accepted[] = $record['id'];
                } elseif ($stored->isSameVersion($record['updatedAt'], $record['deviceId'])) {
                    $accepted[] = $record['id'];
                } else {
                    $rejected[] = $record['id'];
                }

                $this->entityManager->flush();
            }

            return ['rev' => $account->syncRev(), 'accepted' => $accepted, 'rejected' => $rejected];
        });
    }

    /**
     * @return array{rev: int, more: bool, records: list<array{table: string, id: string, rev: int, updatedAt: string, deviceId: string, deleted: bool, payload: string}>}
     */
    public function pull(Account $account, int $since): array
    {
        /** @var list<SyncRecord> $found */
        $found = $this->entityManager->createQuery('SELECT record FROM ' . SyncRecord::class . ' record WHERE record.account = :account AND record.rev > :since ORDER BY record.rev ASC')
            ->setParameter('account', $account)
            ->setParameter('since', $since)
            ->setMaxResults(self::PAGE_SIZE + 1)
            ->getResult();
        $page = \array_slice($found, 0, self::PAGE_SIZE);
        $last = end($page);

        return [
            'rev' => false === $last ? $since : $last->rev(),
            'more' => \count($found) > self::PAGE_SIZE,
            'records' => array_map(static fn (SyncRecord $record): array => $record->describe(), $page),
        ];
    }

    public function forgetTable(Account $account, string $table): int
    {
        if (1 !== preg_match(self::TABLE_PATTERN, $table)) {
            throw new ProblemException(Response::HTTP_UNPROCESSABLE_ENTITY, 'Diese Tabelle gibt es nicht.');
        }

        return $this->entityManager->createQuery('DELETE FROM ' . SyncRecord::class . ' record WHERE record.account = :account AND record.tableName = :table')
            ->setParameter('account', $account)
            ->setParameter('table', $table)
            ->execute();
    }

    /**
     * @return array{table: string, id: string, updatedAt: string, deviceId: string, deleted: bool, payload: string}
     */
    private function read(JsonBody $record, string $now): array
    {
        $table = $record->string('table', 40);
        $id = $record->string('id', 36);
        $updatedAt = $record->string('updatedAt', 24);
        $deviceId = $record->string('deviceId', 36);

        if (
            1 !== preg_match(self::TABLE_PATTERN, $table)
            || 1 !== preg_match(self::ID_PATTERN, $id)
            || 1 !== preg_match(self::ID_PATTERN, $deviceId)
            || 1 !== preg_match(self::TIME_PATTERN, $updatedAt)
        ) {
            throw new ProblemException(Response::HTTP_UNPROCESSABLE_ENTITY, 'Ein Datensatz hat keine gültige Hülle.');
        }

        return [
            'table' => $table,
            'id' => $id,
            'updatedAt' => min($updatedAt, $now),
            'deviceId' => $deviceId,
            'deleted' => $record->boolean('deleted'),
            'payload' => $record->string('payload', self::MAX_PAYLOAD_LENGTH),
        ];
    }
}
