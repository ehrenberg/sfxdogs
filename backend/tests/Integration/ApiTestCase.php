<?php

declare(strict_types=1);

namespace App\Tests\Integration;

use Doctrine\DBAL\Connection;
use Symfony\Bundle\FrameworkBundle\KernelBrowser;
use Symfony\Bundle\FrameworkBundle\Test\WebTestCase;
use Symfony\Component\Clock\Test\ClockSensitiveTrait;
use Symfony\Component\Mime\Email;

abstract class ApiTestCase extends WebTestCase
{
    use ClockSensitiveTrait;

    private const array TABLES = [
        'learning_sighting',
        'learning_term',
        'learning_contributor',
        'survey_answer',
        'survey_question',
        'feedback',
        'sync_record',
        'account_session',
        'login_challenge',
        'account',
    ];

    protected KernelBrowser $client;

    protected function setUp(): void
    {
        parent::setUp();
        $this->client = self::createClient();
        self::getContainer()->get('cache.rate_limiter')->clear();
        $connection = self::getContainer()->get(Connection::class);
        $existing = $connection->createSchemaManager()->listTableNames();
        foreach (self::TABLES as $table) {
            if (\in_array($table, $existing, true)) {
                $connection->executeStatement(\sprintf('DELETE FROM %s', $table));
            }
        }
    }

    /**
     * @param array<string, mixed> $body
     *
     * @return array<array-key, mixed>
     */
    protected function api(string $method, string $uri, ?array $body = null, string $address = '203.0.113.7'): array
    {
        $this->client->request(
            $method,
            $uri,
            server: ['CONTENT_TYPE' => 'application/json', 'REMOTE_ADDR' => $address],
            content: null === $body ? null : json_encode($body, \JSON_THROW_ON_ERROR),
        );
        $content = (string) $this->client->getResponse()->getContent();

        if ('' === $content) {
            return [];
        }

        $decoded = json_decode($content, true, flags: \JSON_THROW_ON_ERROR);
        self::assertIsArray($decoded);

        return $decoded;
    }

    protected static function text(mixed $value): string
    {
        self::assertIsString($value);

        return $value;
    }

    /**
     * @return array<array-key, mixed>
     */
    protected static function map(mixed $value): array
    {
        self::assertIsArray($value);

        return $value;
    }

    protected function statusCode(): int
    {
        return $this->client->getResponse()->getStatusCode();
    }

    protected function lastMail(): Email
    {
        $messages = self::getMailerMessages();
        $last = end($messages);
        self::assertInstanceOf(Email::class, $last);

        return $last;
    }

    protected function codeFromMail(): string
    {
        self::assertSame(1, preg_match('/ist (\d{6})\./', (string) $this->lastMail()->getTextBody(), $found));

        return $found[1];
    }

    protected function tokenFromMail(): string
    {
        self::assertSame(1, preg_match('/#token=([0-9a-f]{64})/', (string) $this->lastMail()->getTextBody(), $found));

        return $found[1];
    }

    /**
     * @return array<array-key, mixed>
     */
    protected function signIn(string $email = 'basti@example.org'): array
    {
        $this->api('POST', '/api/account/login', ['email' => $email]);
        self::assertSame(204, $this->statusCode());
        $account = $this->api('POST', '/api/account/verify', ['email' => $email, 'code' => $this->codeFromMail()]);
        self::assertSame(200, $this->statusCode());

        return $account;
    }
}
