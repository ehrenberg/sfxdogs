<?php

declare(strict_types=1);

namespace App\Tests\Integration\Account;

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
use App\Tests\Integration\ApiTestCase;
use Doctrine\DBAL\Connection;
use PHPUnit\Framework\Attributes\CoversClass;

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
final class AccountFlowTest extends ApiTestCase
{
    public function testSchicktCodeUndLinkUndMeldetMitDemCodeAn(): void
    {
        $this->api('POST', '/api/account/login', ['email' => ' Basti@Example.org ']);

        self::assertSame(204, $this->statusCode());
        $mail = $this->lastMail();
        self::assertSame('basti@example.org', $mail->getTo()[0]->getAddress());
        self::assertStringContainsString($this->codeFromMail(), (string) $mail->getSubject());
        self::assertStringContainsString('http://localhost:5173/konto/bestaetigen#token=', (string) $mail->getTextBody());
        self::assertStringContainsString('15 Minuten', (string) $mail->getTextBody());

        $account = $this->api('POST', '/api/account/verify', ['email' => 'basti@example.org', 'code' => $this->codeFromMail()]);

        self::assertSame(200, $this->statusCode());
        self::assertSame('basti@example.org', $account['email'] ?? null);
        self::assertNull($account['keyBundle'] ?? null);
        self::assertFalse($account['admin'] ?? null);
        $cookie = $this->client->getCookieJar()->get(SessionManager::COOKIE, '/api');
        self::assertNotNull($cookie);
        self::assertTrue($cookie->isHttpOnly());
        self::assertSame('strict', $cookie->getSameSite());
        self::assertSame($account, $this->api('GET', '/api/account'));
    }

    public function testSpeichertWederCodeNochTokenImKlartext(): void
    {
        $this->api('POST', '/api/account/login', ['email' => 'basti@example.org']);
        $code = $this->codeFromMail();
        $token = $this->tokenFromMail();
        $this->api('POST', '/api/account/verify', ['token' => $token]);
        $session = (string) $this->client->getCookieJar()->get(SessionManager::COOKIE, '/api')?->getValue();

        $connection = self::getContainer()->get(Connection::class);
        $stored = json_encode([
            $connection->fetchAllAssociative('SELECT * FROM login_challenge'),
            $connection->fetchAllAssociative('SELECT * FROM account_session'),
        ], \JSON_THROW_ON_ERROR);

        self::assertNotSame('', $session);
        self::assertStringNotContainsString($token, $stored);
        self::assertStringNotContainsString($session, $stored);
        self::assertStringNotContainsString('"' . $code . '"', $stored);
    }

    public function testMeldetMitDemLinkAnUndNurEinmal(): void
    {
        $this->api('POST', '/api/account/login', ['email' => 'basti@example.org']);
        $token = $this->tokenFromMail();
        $code = $this->codeFromMail();

        $first = $this->api('POST', '/api/account/verify', ['token' => $token]);
        self::assertSame(200, $this->statusCode());

        $this->api('POST', '/api/account/verify', ['token' => $token]);
        self::assertSame(401, $this->statusCode());
        $again = $this->api('POST', '/api/account/verify', ['email' => 'basti@example.org', 'code' => $code]);
        self::assertSame(401, $this->statusCode());
        self::assertSame('Der Code passt nicht oder ist abgelaufen. Fordere einfach einen neuen an.', $again['detail'] ?? null);

        $second = $this->signIn();
        self::assertSame($first['id'] ?? null, $second['id'] ?? '');
    }

    public function testSperrtNachFuenfFalschenCodes(): void
    {
        $this->api('POST', '/api/account/login', ['email' => 'basti@example.org']);
        $code = $this->codeFromMail();
        $wrong = '000000' === $code ? '111111' : '000000';

        for ($attempt = 0; $attempt < 5; ++$attempt) {
            $this->api('POST', '/api/account/verify', ['email' => 'basti@example.org', 'code' => $wrong]);
            self::assertSame(401, $this->statusCode());
        }

        $this->api('POST', '/api/account/verify', ['email' => 'basti@example.org', 'code' => $code]);
        self::assertSame(401, $this->statusCode());
        $this->api('POST', '/api/account/verify', ['email' => 'niemand@example.org', 'code' => $code]);
        self::assertSame(401, $this->statusCode());
        $this->api('POST', '/api/account/verify', ['token' => str_repeat('a', 64)]);
        self::assertSame(401, $this->statusCode());
    }

    public function testCodeUndLinkLaufenNachFuenfzehnMinutenAb(): void
    {
        self::mockTime('2026-12-10 10:00:00');
        $this->api('POST', '/api/account/login', ['email' => 'basti@example.org']);
        $code = $this->codeFromMail();
        $token = $this->tokenFromMail();

        self::mockTime('2026-12-10 10:16:00');
        $this->api('POST', '/api/account/verify', ['email' => 'basti@example.org', 'code' => $code]);
        self::assertSame(401, $this->statusCode());
        $this->api('POST', '/api/account/verify', ['token' => $token]);
        self::assertSame(401, $this->statusCode());
    }

    public function testSitzungEndetNachNeunzigTagenUndBeimAbmelden(): void
    {
        self::mockTime('2026-12-10 10:00:00');
        $this->signIn();
        self::mockTime('2027-03-09 09:00:00');
        $this->api('GET', '/api/account');
        self::assertSame(200, $this->statusCode());
        self::mockTime('2027-03-10 11:00:00');
        $problem = $this->api('GET', '/api/account');
        self::assertSame(401, $this->statusCode());
        self::assertSame('Du bist nicht angemeldet.', $problem['detail'] ?? null);

        self::mockTime('2027-03-10 12:00:00');
        $this->signIn();
        $this->api('POST', '/api/account/logout');
        self::assertSame(204, $this->statusCode());
        $this->api('GET', '/api/account');
        self::assertSame(401, $this->statusCode());
        $this->api('POST', '/api/account/logout');
        self::assertSame(204, $this->statusCode());
    }

    public function testLehntUngueltigeEingabenAb(): void
    {
        $problem = $this->api('POST', '/api/account/login', ['email' => 'keine adresse']);
        self::assertSame(422, $this->statusCode());
        self::assertSame('Diese Mailadresse sieht nicht richtig aus. Schau noch einmal drauf.', $problem['detail'] ?? null);

        $this->api('POST', '/api/account/login', []);
        self::assertSame(422, $this->statusCode());
        $this->api('POST', '/api/account/login', ['email' => 12]);
        self::assertSame(422, $this->statusCode());
        $this->api('POST', '/api/account/login', ['email' => str_repeat('a', 250) . '@example.org']);
        self::assertSame(422, $this->statusCode());

        $this->client->request('POST', '/api/account/login', server: ['CONTENT_TYPE' => 'application/json'], content: '{kaputt');
        self::assertSame(400, $this->statusCode());
        $this->client->request('POST', '/api/account/login', server: ['CONTENT_TYPE' => 'application/json'], content: '"text"');
        self::assertSame(400, $this->statusCode());
        self::assertCount(0, self::getMailerMessages());
    }

    public function testBegrenztAnfragenJeAdresseUndJeGeraet(): void
    {
        for ($attempt = 0; $attempt < 5; ++$attempt) {
            $this->api('POST', '/api/account/login', ['email' => 'basti@example.org']);
            self::assertSame(204, $this->statusCode());
        }

        $problem = $this->api('POST', '/api/account/login', ['email' => 'basti@example.org'], '203.0.113.8');
        self::assertSame(429, $this->statusCode());
        self::assertSame('Das waren viele Versuche. Warte kurz, dann geht es wieder.', $problem['detail'] ?? null);
        self::assertGreaterThan(0, (int) $this->client->getResponse()->headers->get('Retry-After'));

        for ($attempt = 0; $attempt < 15; ++$attempt) {
            $this->api('POST', '/api/account/login', ['email' => \sprintf('person%d@example.org', $attempt)]);
        }
        self::assertSame(204, $this->statusCode());
        $this->api('POST', '/api/account/login', ['email' => 'neu@example.org']);
        self::assertSame(429, $this->statusCode());
        $this->api('POST', '/api/account/login', ['email' => 'neu@example.org'], '203.0.113.9');
        self::assertSame(204, $this->statusCode());
    }

    public function testHinterlegtDenSchluesselGenauEinmal(): void
    {
        $this->api('PUT', '/api/account/key', ['keyBundle' => '{"v":1}']);
        self::assertSame(401, $this->statusCode());

        $this->signIn();
        $account = $this->api('PUT', '/api/account/key', ['keyBundle' => '{"v":1}']);
        self::assertSame(200, $this->statusCode());
        self::assertSame('{"v":1}', $account['keyBundle'] ?? null);

        $problem = $this->api('PUT', '/api/account/key', ['keyBundle' => '{"v":2}']);
        self::assertSame(409, $this->statusCode());
        self::assertSame('Für dieses Konto gibt es schon einen Schlüssel.', $problem['detail'] ?? null);
        self::assertSame('{"v":1}', $this->api('GET', '/api/account')['keyBundle'] ?? null);
    }

    public function testLoeschtDasKontoMitAllenSitzungen(): void
    {
        $this->api('DELETE', '/api/account');
        self::assertSame(401, $this->statusCode());

        $this->signIn();
        $this->api('DELETE', '/api/account');
        self::assertSame(204, $this->statusCode());
        $this->api('GET', '/api/account');
        self::assertSame(401, $this->statusCode());

        $connection = self::getContainer()->get(Connection::class);
        self::assertSame([], $connection->fetchFirstColumn('SELECT id FROM account'));
        self::assertSame([], $connection->fetchFirstColumn('SELECT id FROM account_session'));
    }

    public function testErkenntAdminsAnDerAdresse(): void
    {
        self::assertTrue($this->signIn('Admin@example.org')['admin'] ?? null);
        self::assertGreaterThan(new \DateTimeImmutable('2020-01-01'), self::getContainer()->get('doctrine.orm.entity_manager')->getRepository(Account::class)->findOneBy(['email' => 'admin@example.org'])?->createdAt());
    }
}
