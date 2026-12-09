<?php

declare(strict_types=1);

namespace App\Tests\Integration\Shared\Logging;

use Monolog\Formatter\JsonFormatter;
use PHPUnit\Framework\Attributes\CoversNothing;
use Symfony\Bundle\FrameworkBundle\KernelBrowser;
use Symfony\Bundle\FrameworkBundle\Test\WebTestCase;

#[CoversNothing]
final class LogPrivacyTest extends WebTestCase
{
    private const string IP = '203.0.113.77';
    private const string INHALT = 'Bello hat heute am Zaun gebellt';

    public function testLogsEinerGutenAnfrageEnthaltenWederIpNochInhalt(): void
    {
        $client = self::createClient();

        $client->request('GET', '/api/health', server: ['REMOTE_ADDR' => self::IP]);

        self::assertSame(200, $client->getResponse()->getStatusCode());
        $this->assertLogsOhneIpUndInhalt($client);
    }

    public function testLogsEinesFehlersEnthaltenWederIpNochInhalt(): void
    {
        $client = self::createClient();

        $client->request(
            'POST',
            '/api/health',
            server: ['REMOTE_ADDR' => self::IP, 'CONTENT_TYPE' => 'application/json'],
            content: json_encode(['notiz' => self::INHALT], \JSON_THROW_ON_ERROR),
        );

        self::assertSame(405, $client->getResponse()->getStatusCode());
        $this->assertLogsOhneIpUndInhalt($client);
    }

    private function assertLogsOhneIpUndInhalt(KernelBrowser $client): void
    {
        $records = $client->getContainer()->get('monolog.handler.records')->getRecords();
        self::assertNotEmpty($records);
        $formatter = new JsonFormatter(includeStacktraces: true);

        foreach ($records as $record) {
            $zeile = $formatter->format($record);
            self::assertStringNotContainsString(self::IP, $zeile);
            self::assertStringNotContainsString(self::INHALT, $zeile);
        }
    }
}
