<?php

declare(strict_types=1);

namespace App\Tests\Integration\Feedback;

use App\Feedback\Entity\Feedback;
use App\Feedback\FeedbackController;
use App\Shared\Http\JsonBody;
use App\Shared\Limit\RequestLimiter;
use App\Tests\Integration\ApiTestCase;
use Doctrine\DBAL\Connection;
use PHPUnit\Framework\Attributes\CoversClass;

#[CoversClass(FeedbackController::class)]
#[CoversClass(Feedback::class)]
#[CoversClass(JsonBody::class)]
#[CoversClass(RequestLimiter::class)]
final class FeedbackTest extends ApiTestCase
{
    private const array VALID = ['kind' => 'idea', 'message' => 'Ein Dunkelmodus wäre schön.', 'appVersion' => '0.1.0'];

    public function testSpeichertFeedbackOhneSpurZurPersonUndSchicktEineMail(): void
    {
        $this->api('POST', '/api/feedback', self::VALID + ['website' => '']);

        self::assertSame(204, $this->statusCode());
        $rows = self::getContainer()->get(Connection::class)->fetchAllAssociative('SELECT * FROM feedback');
        self::assertCount(1, $rows);
        self::assertSame('idea', $rows[0]['kind']);
        self::assertSame('Ein Dunkelmodus wäre schön.', $rows[0]['message']);
        self::assertSame('0.1.0', $rows[0]['app_version']);
        self::assertNull($rows[0]['contact']);
        self::assertSame(['id', 'kind', 'message', 'app_version', 'contact', 'created_at'], array_keys($rows[0]));
        self::assertStringNotContainsString('203.0.113.7', json_encode($rows, \JSON_THROW_ON_ERROR));

        $mail = $this->lastMail();
        self::assertSame('pflege@example.org', $mail->getTo()[0]->getAddress());
        self::assertSame('Feedback zu SFX Dogs: Idee', $mail->getSubject());
        self::assertStringContainsString('Ein Dunkelmodus wäre schön.', (string) $mail->getTextBody());
        self::assertStringContainsString('Version: 0.1.0', (string) $mail->getTextBody());
        self::assertStringContainsString('Antwort an: nicht gewünscht', (string) $mail->getTextBody());
    }

    public function testNimmtEineAdresseFuerDieAntwortNurAufWunsch(): void
    {
        $this->api('POST', '/api/feedback', ['kind' => 'bug', 'contact' => 'basti@example.org'] + self::VALID);

        self::assertSame(204, $this->statusCode());
        self::assertStringContainsString('Antwort an: basti@example.org', (string) $this->lastMail()->getTextBody());
        self::assertSame('Feedback zu SFX Dogs: Fehler', $this->lastMail()->getSubject());

        $problem = $this->api('POST', '/api/feedback', ['contact' => 'keine adresse'] + self::VALID);
        self::assertSame(422, $this->statusCode());
        self::assertSame('Diese Mailadresse sieht nicht richtig aus. Schau noch einmal drauf.', $problem['detail'] ?? null);
    }

    public function testVerwirftStillWasInsVersteckteFeldSchreibt(): void
    {
        $this->api('POST', '/api/feedback', self::VALID + ['website' => 'https://spam.example']);

        self::assertSame(204, $this->statusCode());
        self::assertSame([], self::getContainer()->get(Connection::class)->fetchFirstColumn('SELECT id FROM feedback'));
        self::assertCount(0, self::getMailerMessages());
    }

    public function testLehntUnvollstaendigesAb(): void
    {
        foreach ([
            ['kind' => 'werbung'],
            ['kind' => null],
            ['message' => ''],
            ['message' => str_repeat('a', 2001)],
            ['appVersion' => null],
        ] as $broken) {
            $this->api('POST', '/api/feedback', $broken + self::VALID);
            self::assertSame(422, $this->statusCode());
        }

        self::assertSame('Wähle aus, worum es geht.', $this->api('POST', '/api/feedback', ['kind' => 'werbung'] + self::VALID)['detail'] ?? null);
        self::assertCount(0, self::getMailerMessages());
    }

    public function testBegrenztAufFuenfProStundeUndGeraet(): void
    {
        for ($attempt = 0; $attempt < 5; ++$attempt) {
            $this->api('POST', '/api/feedback', self::VALID);
            self::assertSame(204, $this->statusCode());
        }

        $problem = $this->api('POST', '/api/feedback', self::VALID);
        self::assertSame(429, $this->statusCode());
        self::assertSame('Danke, das war schon einiges. Schick das nächste gern etwas später.', $problem['detail'] ?? null);
        $this->api('POST', '/api/feedback', self::VALID, '203.0.113.99');
        self::assertSame(204, $this->statusCode());
    }
}
