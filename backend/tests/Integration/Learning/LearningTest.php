<?php

declare(strict_types=1);

namespace App\Tests\Integration\Learning;

use App\Account\AccountController;
use App\Account\Entity\Account;
use App\Account\Entity\AccountSession;
use App\Account\Entity\LoginChallenge;
use App\Account\LoginRequester;
use App\Account\LoginSecrets;
use App\Account\LoginVerifier;
use App\Account\SessionManager;
use App\Admin\AdminController;
use App\Learning\Entity\LearningContributor;
use App\Learning\Entity\LearningSighting;
use App\Learning\Entity\LearningTerm;
use App\Learning\LearningController;
use App\Learning\LearningStore;
use App\Shared\Http\JsonBody;
use App\Shared\Limit\RequestLimiter;
use App\Tests\Integration\ApiTestCase;
use Doctrine\DBAL\Connection;
use PHPUnit\Framework\Attributes\CoversClass;

#[CoversClass(LearningController::class)]
#[CoversClass(LearningStore::class)]
#[CoversClass(LearningTerm::class)]
#[CoversClass(LearningSighting::class)]
#[CoversClass(LearningContributor::class)]
#[CoversClass(AdminController::class)]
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
final class LearningTest extends ApiTestCase
{
    public function testZeigtEinenBegriffErstAbZehnGeraetenUndLaesstIhnFreigeben(): void
    {
        for ($device = 1; $device <= 9; ++$device) {
            $this->send($device, [['kind' => 'tag', 'text' => '  Bau   Stelle '], ['kind' => 'topic', 'text' => 'Nur ich ' . $device]]);
            self::assertSame(204, $this->statusCode());
        }
        self::assertSame(['terms' => []], $this->api('GET', '/api/learning/terms', null, '203.0.113.77'));
        self::assertSame(200, $this->statusCode());
        $this->signIn('admin@example.org');
        $before = $this->api('GET', '/api/admin/learning');
        self::assertSame(['visibleFrom' => 10, 'contributors' => 9, 'terms' => []], $before);

        $this->send(10, [['kind' => 'tag', 'text' => 'bau stelle'], ['kind' => 'tag', 'text' => 'BAU STELLE']]);
        $terms = self::map($this->api('GET', '/api/admin/learning')['terms'] ?? null);
        self::assertCount(1, $terms);
        $term = self::map($terms[0] ?? null);
        self::assertSame(['terms' => []], $this->api('GET', '/api/learning/terms', null, '203.0.113.77'));
        self::assertSame(['tag', 'bau stelle', 10, false], [$term['kind'] ?? null, $term['text'] ?? null, $term['devices'] ?? null, $term['approved'] ?? null]);

        $this->api('PUT', '/api/admin/learning/' . self::text($term['id'] ?? null) . '/approved', ['approved' => true]);
        self::assertSame(204, $this->statusCode());
        $approved = self::map(self::map($this->api('GET', '/api/admin/learning')['terms'] ?? null)[0] ?? null);
        self::assertTrue($approved['approved'] ?? null);

        self::assertSame('Bau Stelle', $term['label'] ?? null);
        self::assertSame(['terms' => [['kind' => 'tag', 'text' => 'Bau Stelle']]], $this->api('GET', '/api/learning/terms', null, '203.0.113.77'));

        $this->api('PUT', '/api/admin/learning/' . self::text($term['id'] ?? null) . '/label', ['label' => '  Baustelle   am Weg ']);
        self::assertSame(204, $this->statusCode());
        self::assertSame(['terms' => [['kind' => 'tag', 'text' => 'Baustelle am Weg']]], $this->api('GET', '/api/learning/terms', null, '203.0.113.77'));
        $this->api('PUT', '/api/admin/learning/' . self::text($term['id'] ?? null) . '/label', ['label' => ' ']);
        self::assertSame(422, $this->statusCode());
        $this->api('PUT', '/api/admin/learning/' . self::text($term['id'] ?? null) . '/label', ['label' => str_repeat('a', 121)]);
        self::assertSame(422, $this->statusCode());
        $this->api('PUT', '/api/admin/learning/gibt-es-nicht/label', ['label' => 'Egal']);
        self::assertSame(404, $this->statusCode());

        $this->api('PUT', '/api/admin/learning/gibt-es-nicht/approved', ['approved' => true]);
        self::assertSame(404, $this->statusCode());
    }

    public function testErsetztDasPaketEinesGeraetsUndVergisstEsAufWunsch(): void
    {
        for ($device = 1; $device <= 10; ++$device) {
            $this->send($device, [['kind' => 'aid', 'text' => 'Schleppleine']]);
        }
        $this->signIn('admin@example.org');
        self::assertCount(1, self::map($this->api('GET', '/api/admin/learning')['terms'] ?? null));

        $this->send(10, [['kind' => 'aid', 'text' => 'Futterdummy']], '203.0.113.99');
        self::assertSame(204, $this->statusCode());
        $after = $this->api('GET', '/api/admin/learning');
        self::assertSame([], $after['terms'] ?? null);
        self::assertSame(10, $after['contributors'] ?? null);

        $this->send(10, [['kind' => 'aid', 'text' => 'Schleppleine']], '203.0.113.99');
        $this->api('DELETE', '/api/learning/packages/' . $this->contributor(1), null, '203.0.113.98');
        self::assertSame(204, $this->statusCode());
        $forgotten = $this->api('GET', '/api/admin/learning');
        self::assertSame([], $forgotten['terms'] ?? null);
        self::assertSame(9, $forgotten['contributors'] ?? null);
    }

    public function testSpeichertDieKennungNurAlsHash(): void
    {
        $this->send(1, [['kind' => 'method', 'text' => 'Im Bogen vorbeigehen']]);
        $connection = self::getContainer()->get(Connection::class);
        $stored = $connection->fetchFirstColumn('SELECT contributor FROM learning_contributor');
        self::assertCount(1, $stored);
        self::assertMatchesRegularExpression('/^[0-9a-f]{64}$/', self::text($stored[0] ?? null));
        self::assertNotSame($this->contributor(1), $stored[0]);
        self::assertSame($stored, $connection->fetchFirstColumn('SELECT contributor FROM learning_sighting'));
    }

    public function testLehntUnpassendePaketeAb(): void
    {
        $valid = ['contributorId' => $this->contributor(1), 'appVersion' => '0.1.0', 'terms' => [], 'entries' => 1, 'walks' => 1, 'dogs' => 1];
        foreach ([
            ['contributorId' => 'basti@example.org'],
            ['terms' => [['kind' => 'note', 'text' => 'Geheim']]],
            ['terms' => [['kind' => 'tag', 'text' => str_repeat('a', 121)]]],
            ['terms' => 'viele'],
            ['entries' => -1],
            ['dogs' => 1_000_001],
            ['walks' => 'drei'],
        ] as $change) {
            $problem = $this->api('POST', '/api/learning/packages', [...$valid, ...$change]);
            self::assertSame(422, $this->statusCode(), json_encode($change, \JSON_THROW_ON_ERROR));
            self::assertIsString($problem['detail'] ?? null);
        }
        $this->api('DELETE', '/api/learning/packages/quatsch');
        self::assertSame(422, $this->statusCode());
        $this->api('POST', '/api/learning/packages', $valid);
        self::assertSame(204, $this->statusCode());
    }

    public function testBremstZuVielePakete(): void
    {
        for ($attempt = 1; $attempt <= 10; ++$attempt) {
            $this->send(1, [], '203.0.113.50');
            self::assertSame(204, $this->statusCode());
        }
        $problem = $this->send(1, [], '203.0.113.50');
        self::assertSame(429, $this->statusCode());
        self::assertSame('Das waren viele Pakete. Warte kurz, dann geht es wieder.', $problem['detail'] ?? null);
    }

    public function testLaesstNurAdminsAnDieBegriffe(): void
    {
        $this->api('GET', '/api/admin/learning');
        self::assertSame(401, $this->statusCode());
        $this->signIn('basti@example.org');
        $this->api('PUT', '/api/admin/learning/x/approved', ['approved' => true]);
        self::assertSame(403, $this->statusCode());
        $this->api('PUT', '/api/admin/learning/x/label', ['label' => 'Egal']);
        self::assertSame(403, $this->statusCode());
    }

    private function contributor(int $device): string
    {
        return \sprintf('0195f0c0-0000-4000-8000-%012d', $device);
    }

    /**
     * @param list<array{kind: string, text: string}> $terms
     *
     * @return array<array-key, mixed>
     */
    private function send(int $device, array $terms, ?string $address = null): array
    {
        return $this->api('POST', '/api/learning/packages', [
            'contributorId' => $this->contributor($device),
            'appVersion' => '0.1.0',
            'terms' => $terms,
            'entries' => 46,
            'walks' => 12,
            'dogs' => 2,
        ], $address ?? '203.0.113.' . $device);
    }
}
