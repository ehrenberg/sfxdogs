<?php

declare(strict_types=1);

namespace App\Tests\Integration\Health;

use App\Health\HealthController;
use App\Shared\Problem\ProblemException;
use App\Shared\Problem\ProblemResponseListener;
use PHPUnit\Framework\Attributes\CoversClass;
use Symfony\Bundle\FrameworkBundle\Test\WebTestCase;

#[CoversClass(HealthController::class)]
#[CoversClass(ProblemException::class)]
#[CoversClass(ProblemResponseListener::class)]
final class HealthEndpointTest extends WebTestCase
{
    private const string UNERREICHBARE_DATENBANK = 'mysql://sfxdogs:sfxdogs@127.0.0.1:1/sfxdogs_test?serverVersion=11.8.2-MariaDB&charset=utf8mb4';

    private ?string $urspruenglicheDatenbank = null;

    protected function tearDown(): void
    {
        if (null !== $this->urspruenglicheDatenbank) {
            $_ENV['DATABASE_URL'] = $this->urspruenglicheDatenbank;
            $_SERVER['DATABASE_URL'] = $this->urspruenglicheDatenbank;
            $this->urspruenglicheDatenbank = null;
        }

        parent::tearDown();
    }

    public function testMeldetOkMitVersionWennDieDatenbankErreichbarIst(): void
    {
        $client = self::createClient();

        $client->request('GET', '/api/health');

        $response = $client->getResponse();
        self::assertSame(200, $response->getStatusCode());
        self::assertSame('application/json', $response->headers->get('Content-Type'));
        self::assertSame(
            ['status' => 'ok', 'version' => self::getContainer()->getParameter('app.version')],
            json_decode((string) $response->getContent(), true, flags: \JSON_THROW_ON_ERROR),
        );
    }

    public function testMeldet503AlsProblemOhneStacktraceWennDieDatenbankFehlt(): void
    {
        $this->trenneDieDatenbank();
        $client = self::createClient();

        $client->request('GET', '/api/health');

        $response = $client->getResponse();
        $inhalt = (string) $response->getContent();
        $problem = json_decode($inhalt, true, flags: \JSON_THROW_ON_ERROR);
        self::assertSame(503, $response->getStatusCode());
        self::assertStringStartsWith('application/problem+json', (string) $response->headers->get('Content-Type'));
        self::assertIsArray($problem);
        self::assertSame(503, $problem['status'] ?? null);
        self::assertSame('Die Datenbank ist nicht erreichbar.', $problem['detail'] ?? null);
        self::assertArrayHasKey('title', $problem);
        self::assertArrayHasKey('type', $problem);
        self::assertArrayNotHasKey('trace', $problem);
        self::assertStringNotContainsString('HealthController.php', $inhalt);
        self::assertStringNotContainsString('SQLSTATE', $inhalt);
    }

    public function testMeldet503AlsProblemAuchFuerBrowser(): void
    {
        $this->trenneDieDatenbank();
        $client = self::createClient();

        $client->request('GET', '/api/health', server: ['HTTP_ACCEPT' => 'text/html,application/xhtml+xml']);

        $response = $client->getResponse();
        self::assertSame(503, $response->getStatusCode());
        self::assertStringStartsWith('application/problem+json', (string) $response->headers->get('Content-Type'));
        self::assertStringNotContainsString('HealthController.php', (string) $response->getContent());
    }

    public function testErlaubtNurGet(): void
    {
        $client = self::createClient();

        $client->request('POST', '/api/health');

        $response = $client->getResponse();
        self::assertSame(405, $response->getStatusCode());
        self::assertStringStartsWith('application/problem+json', (string) $response->headers->get('Content-Type'));
    }

    public function testMeldetUnbekanntePfadeDerApiAlsProblem(): void
    {
        $client = self::createClient();

        $client->request('GET', '/api/gibt-es-nicht?geheim=abc123');

        $response = $client->getResponse();
        $inhalt = (string) $response->getContent();
        $problem = json_decode($inhalt, true, flags: \JSON_THROW_ON_ERROR);
        self::assertSame(404, $response->getStatusCode());
        self::assertStringStartsWith('application/problem+json', (string) $response->headers->get('Content-Type'));
        self::assertIsArray($problem);
        self::assertSame(404, $problem['status'] ?? null);
        self::assertSame('Not Found', $problem['title'] ?? null);
        self::assertArrayNotHasKey('detail', $problem);
        self::assertStringNotContainsString('gibt-es-nicht', $inhalt);
        self::assertStringNotContainsString('abc123', $inhalt);
    }

    private function trenneDieDatenbank(): void
    {
        $aktuell = $_SERVER['DATABASE_URL'] ?? null;
        self::assertIsString($aktuell);
        $this->urspruenglicheDatenbank = $aktuell;
        $_ENV['DATABASE_URL'] = self::UNERREICHBARE_DATENBANK;
        $_SERVER['DATABASE_URL'] = self::UNERREICHBARE_DATENBANK;
    }
}
