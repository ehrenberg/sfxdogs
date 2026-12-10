<?php

declare(strict_types=1);

namespace App\Tests\Integration\Sync;

use App\Account\AccountController;
use App\Account\Entity\Account;
use App\Account\Entity\AccountSession;
use App\Account\Entity\LoginChallenge;
use App\Account\LoginRequester;
use App\Account\LoginSecrets;
use App\Account\LoginVerifier;
use App\Account\SessionManager;
use App\Shared\Http\JsonBody;
use App\Shared\Limit\RequestLimiter;
use App\Sync\Entity\SyncRecord;
use App\Sync\SyncController;
use App\Sync\SyncStore;
use App\Tests\Integration\ApiTestCase;
use PHPUnit\Framework\Attributes\CoversClass;

#[CoversClass(SyncController::class)]
#[CoversClass(SyncStore::class)]
#[CoversClass(SyncRecord::class)]
#[CoversClass(AccountController::class)]
#[CoversClass(Account::class)]
#[CoversClass(AccountSession::class)]
#[CoversClass(LoginChallenge::class)]
#[CoversClass(LoginRequester::class)]
#[CoversClass(LoginSecrets::class)]
#[CoversClass(LoginVerifier::class)]
#[CoversClass(SessionManager::class)]
#[CoversClass(JsonBody::class)]
#[CoversClass(RequestLimiter::class)]
final class SyncFlowTest extends ApiTestCase
{
    private const string DEVICE_A = '01938f6e-0000-7000-8000-00000000000a';
    private const string DEVICE_B = '01938f6e-0000-7000-8000-00000000000b';

    public function testVerlangtEineAnmeldung(): void
    {
        $this->api('POST', '/api/sync/push', ['records' => []]);
        self::assertSame(401, $this->statusCode());
        $this->api('GET', '/api/sync/pull');
        self::assertSame(401, $this->statusCode());
    }

    public function testNimmtDatensaetzeAnUndGibtSieNachRevisionZurueck(): void
    {
        self::mockTime('2026-12-10 12:00:00');
        $this->signIn();

        $pushed = $this->api('POST', '/api/sync/push', ['records' => [
            $this->record(1, 'walks', '2026-12-10T10:00:00.000Z'),
            $this->record(2, 'moments', '2026-12-10T10:05:00.000Z'),
        ]]);
        self::assertSame(200, $this->statusCode());
        self::assertSame(['rev' => 2, 'accepted' => [$this->id(1), $this->id(2)], 'rejected' => []], $pushed);

        $pulled = $this->api('GET', '/api/sync/pull?since=0');
        self::assertSame(2, $pulled['rev'] ?? null);
        self::assertFalse($pulled['more'] ?? null);
        self::assertSame([
            ['table' => 'walks', 'id' => $this->id(1), 'rev' => 1, 'updatedAt' => '2026-12-10T10:00:00.000Z', 'deviceId' => self::DEVICE_A, 'deleted' => false, 'payload' => 'geheim-1'],
            ['table' => 'moments', 'id' => $this->id(2), 'rev' => 2, 'updatedAt' => '2026-12-10T10:05:00.000Z', 'deviceId' => self::DEVICE_A, 'deleted' => false, 'payload' => 'geheim-2'],
        ], $pulled['records'] ?? null);

        self::assertSame(['rev' => 2, 'more' => false, 'records' => []], $this->api('GET', '/api/sync/pull?since=2'));
        self::assertCount(2, (array) ($this->api('GET', '/api/sync/pull?since=-5')['records'] ?? []));
    }

    public function testNeueresUpdatedAtGewinntUndBeiGleichstandDasHoehereGeraet(): void
    {
        self::mockTime('2026-12-10 12:00:00');
        $this->signIn();
        $this->api('POST', '/api/sync/push', ['records' => [$this->record(1, 'walks', '2026-12-10T10:00:00.000Z')]]);

        $older = $this->api('POST', '/api/sync/push', ['records' => [
            $this->record(1, 'walks', '2026-12-10T09:00:00.000Z', self::DEVICE_B, 'alt'),
        ]]);
        self::assertSame(['rev' => 1, 'accepted' => [], 'rejected' => [$this->id(1)]], $older);

        $same = $this->api('POST', '/api/sync/push', ['records' => [$this->record(1, 'walks', '2026-12-10T10:00:00.000Z')]]);
        self::assertSame(['rev' => 1, 'accepted' => [$this->id(1)], 'rejected' => []], $same);

        $tie = $this->api('POST', '/api/sync/push', ['records' => [
            $this->record(1, 'walks', '2026-12-10T10:00:00.000Z', self::DEVICE_B, 'gleichstand'),
        ]]);
        self::assertSame(['rev' => 2, 'accepted' => [$this->id(1)], 'rejected' => []], $tie);

        $newer = $this->api('POST', '/api/sync/push', ['records' => [
            ['deleted' => true] + $this->record(1, 'walks', '2026-12-10T11:00:00.000Z', self::DEVICE_A, 'neu'),
        ]]);
        self::assertSame(3, $newer['rev'] ?? null);

        $records = (array) ($this->api('GET', '/api/sync/pull?since=1')['records'] ?? []);
        self::assertCount(1, $records);
        self::assertSame(
            ['table' => 'walks', 'id' => $this->id(1), 'rev' => 3, 'updatedAt' => '2026-12-10T11:00:00.000Z', 'deviceId' => self::DEVICE_A, 'deleted' => true, 'payload' => 'neu'],
            $records[0],
        );
    }

    public function testKapptZeitstempelAusDerZukunft(): void
    {
        self::mockTime('2026-12-10 12:00:00');
        $this->signIn();
        $this->api('POST', '/api/sync/push', ['records' => [$this->record(1, 'walks', '2031-01-01T00:00:00.000Z')]]);

        $records = (array) ($this->api('GET', '/api/sync/pull')['records'] ?? []);
        self::assertIsArray($records[0] ?? null);
        self::assertSame('2026-12-10T12:00:00.000Z', $records[0]['updatedAt'] ?? null);
    }

    public function testLiefertInSeitenZuZweihundert(): void
    {
        self::mockTime('2026-12-10 12:00:00');
        $this->signIn();
        $records = [];
        for ($index = 1; $index <= 200; ++$index) {
            $records[] = $this->record($index, 'moments', '2026-12-10T10:00:00.000Z');
        }
        $this->api('POST', '/api/sync/push', ['records' => $records]);
        self::assertSame(200, $this->statusCode());
        $this->api('POST', '/api/sync/push', ['records' => [$this->record(201, 'moments', '2026-12-10T10:00:00.000Z')]]);

        $first = $this->api('GET', '/api/sync/pull?since=0');
        self::assertTrue($first['more'] ?? null);
        self::assertSame(200, $first['rev'] ?? null);
        self::assertCount(200, (array) ($first['records'] ?? []));
        $second = $this->api('GET', '/api/sync/pull?since=200');
        self::assertFalse($second['more'] ?? null);
        self::assertSame(201, $second['rev'] ?? null);

        $this->api('POST', '/api/sync/push', ['records' => [...$records, $this->record(202, 'moments', '2026-12-10T10:00:00.000Z')]]);
        self::assertSame(422, $this->statusCode());
    }

    public function testLehntKaputteHuellenAb(): void
    {
        $this->signIn();
        $valid = $this->record(1, 'walks', '2026-12-10T10:00:00.000Z');

        foreach ([
            ['table' => 'walks; DROP'],
            ['id' => 'keine-uuid'],
            ['deviceId' => 'x'],
            ['updatedAt' => '10.12.2026'],
            ['payload' => ''],
            ['payload' => 12],
        ] as $broken) {
            $problem = $this->api('POST', '/api/sync/push', ['records' => [$broken + $valid]]);
            self::assertSame(422, $this->statusCode());
            self::assertArrayHasKey('detail', $problem);
        }

        $this->api('POST', '/api/sync/push', ['records' => 'nichts']);
        self::assertSame(422, $this->statusCode());
        $this->api('POST', '/api/sync/push', ['records' => ['text']]);
        self::assertSame(422, $this->statusCode());
        self::assertSame([], $this->api('GET', '/api/sync/pull')['records'] ?? null);
    }

    public function testTrenntKontenUndLoeschtDatenMitDemKonto(): void
    {
        $this->signIn('eins@example.org');
        $this->api('POST', '/api/sync/push', ['records' => [$this->record(1, 'walks', '2026-12-10T10:00:00.000Z')]]);
        $this->api('POST', '/api/account/logout');

        $this->signIn('zwei@example.org');
        self::assertSame([], $this->api('GET', '/api/sync/pull')['records'] ?? null);
        $own = $this->api('POST', '/api/sync/push', ['records' => [$this->record(1, 'walks', '2026-12-10T09:00:00.000Z')]]);
        self::assertSame(1, $own['rev'] ?? null);
        $this->api('DELETE', '/api/account');
        self::assertSame(204, $this->statusCode());

        $this->signIn('eins@example.org');
        self::assertCount(1, (array) ($this->api('GET', '/api/sync/pull')['records'] ?? []));
    }

    public function testLoeschtEineTabelleNurImEigenenKonto(): void
    {
        $this->api('DELETE', '/api/sync/tables/healthEntries');
        self::assertSame(401, $this->statusCode());

        $this->signIn('eins@example.org');
        $this->api('POST', '/api/sync/push', ['records' => [$this->record(1, 'healthEntries', '2026-12-10T10:00:00.000Z')]]);
        $this->api('POST', '/api/account/logout');

        $this->signIn('zwei@example.org');
        $this->api('POST', '/api/sync/push', ['records' => [
            $this->record(1, 'walks', '2026-12-10T10:00:00.000Z'),
            $this->record(2, 'healthEntries', '2026-12-10T10:00:00.000Z'),
            ['deleted' => true] + $this->record(3, 'healthEntries', '2026-12-10T10:00:00.000Z'),
        ]]);

        self::assertSame(['deleted' => 2], $this->api('DELETE', '/api/sync/tables/healthEntries'));
        self::assertSame(200, $this->statusCode());
        self::assertSame(['deleted' => 0], $this->api('DELETE', '/api/sync/tables/healthEntries'));
        $left = (array) ($this->api('GET', '/api/sync/pull')['records'] ?? []);
        self::assertCount(1, $left);
        self::assertIsArray($left[0]);
        self::assertSame('walks', $left[0]['table'] ?? null);

        $again = $this->api('POST', '/api/sync/push', ['records' => [$this->record(2, 'healthEntries', '2026-12-10T10:00:00.000Z')]]);
        self::assertSame(['rev' => 4, 'accepted' => [$this->id(2)], 'rejected' => []], $again);

        $problem = $this->api('DELETE', '/api/sync/tables/walks;DROP');
        self::assertSame(422, $this->statusCode());
        self::assertArrayHasKey('detail', $problem);
        $this->api('POST', '/api/account/logout');

        $this->signIn('eins@example.org');
        self::assertCount(1, (array) ($this->api('GET', '/api/sync/pull')['records'] ?? []));
    }

    public function testBegrenztDenAbgleichJeKonto(): void
    {
        $this->signIn();
        for ($attempt = 0; $attempt < 600; ++$attempt) {
            $this->api('GET', '/api/sync/pull?since=5');
        }
        self::assertSame(200, $this->statusCode());
        $problem = $this->api('GET', '/api/sync/pull?since=5');
        self::assertSame(429, $this->statusCode());
        self::assertSame('Der Abgleich läuft gerade sehr oft. Er geht gleich von selbst weiter.', $problem['detail'] ?? null);
        $this->api('POST', '/api/sync/push', ['records' => []]);
        self::assertSame(429, $this->statusCode());
    }

    private function id(int $number): string
    {
        return \sprintf('01938f6e-0000-7000-8000-%012d', $number);
    }

    /**
     * @return array<string, mixed>
     */
    private function record(int $number, string $table, string $updatedAt, string $deviceId = self::DEVICE_A, ?string $payload = null): array
    {
        return [
            'table' => $table,
            'id' => $this->id($number),
            'updatedAt' => $updatedAt,
            'deviceId' => $deviceId,
            'deleted' => false,
            'payload' => $payload ?? \sprintf('geheim-%d', $number),
        ];
    }
}
