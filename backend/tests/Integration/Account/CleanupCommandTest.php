<?php

declare(strict_types=1);

namespace App\Tests\Integration\Account;

use App\Account\AccountController;
use App\Account\Command\CleanupCommand;
use App\Account\Entity\Account;
use App\Account\Entity\AccountSession;
use App\Account\Entity\LoginChallenge;
use App\Account\LoginRequester;
use App\Account\LoginSecrets;
use App\Account\LoginVerifier;
use App\Account\SessionManager;
use App\Shared\Http\ApiResponseHeadersListener;
use App\Shared\Http\JsonBody;
use App\Shared\Limit\RequestLimiter;
use App\Tests\Integration\ApiTestCase;
use Doctrine\DBAL\Connection;
use PHPUnit\Framework\Attributes\CoversClass;
use Symfony\Bundle\FrameworkBundle\Console\Application;
use Symfony\Component\Console\Tester\CommandTester;

#[CoversClass(CleanupCommand::class)]
#[CoversClass(ApiResponseHeadersListener::class)]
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
final class CleanupCommandTest extends ApiTestCase
{
    public function testEntferntNurWasAbgelaufenIst(): void
    {
        self::mockTime('2026-09-01 10:00:00');
        $this->signIn('alt@example.org');
        self::mockTime('2026-11-01 10:00:00');
        $this->signIn('neu@example.org');
        $this->api('POST', '/api/account/login', ['email' => 'liegen@example.org']);
        self::mockTime('2026-12-10 10:00:00');
        $connection = self::getContainer()->get(Connection::class);
        self::assertCount(2, $connection->fetchFirstColumn('SELECT id FROM account_session'));
        self::assertCount(2, $connection->fetchFirstColumn('SELECT id FROM login_challenge'));

        $tester = new CommandTester(new Application(self::$kernel ?? self::bootKernel())->find('app:cleanup'));
        $tester->execute([]);

        $tester->assertCommandIsSuccessful();
        self::assertStringContainsString('3 abgelaufene Einträge entfernt.', $tester->getDisplay());
        self::assertCount(1, $connection->fetchFirstColumn('SELECT id FROM account_session'));
        self::assertSame([], $connection->fetchFirstColumn('SELECT id FROM login_challenge'));
        self::assertCount(2, $connection->fetchFirstColumn('SELECT id FROM account'));
        $this->api('GET', '/api/account');
        self::assertSame(200, $this->statusCode());
    }

    public function testAntwortenDerApiWerdenNieGespeichertUndNieEingebettet(): void
    {
        $this->api('GET', '/api/health');

        $headers = $this->client->getResponse()->headers;
        self::assertStringContainsString('no-store', (string) $headers->get('Cache-Control'));
        self::assertSame('nosniff', $headers->get('X-Content-Type-Options'));
        self::assertSame('no-referrer', $headers->get('Referrer-Policy'));
        self::assertSame("default-src 'none'; frame-ancestors 'none'", $headers->get('Content-Security-Policy'));

        $this->api('GET', '/api/gibt-es-nicht');
        self::assertStringContainsString('no-store', (string) $this->client->getResponse()->headers->get('Cache-Control'));
    }
}
