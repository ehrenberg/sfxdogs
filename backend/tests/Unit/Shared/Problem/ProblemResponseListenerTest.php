<?php

declare(strict_types=1);

namespace App\Tests\Unit\Shared\Problem;

use App\Shared\Problem\ProblemException;
use App\Shared\Problem\ProblemResponseListener;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\TestCase;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Event\ExceptionEvent;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;
use Symfony\Component\HttpKernel\Exception\TooManyRequestsHttpException;
use Symfony\Component\HttpKernel\HttpKernelInterface;

#[CoversClass(ProblemException::class)]
#[CoversClass(ProblemResponseListener::class)]
final class ProblemResponseListenerTest extends TestCase
{
    public function testWandeltEigeneProblemeInEineAntwortMitStatusTitelUndDetail(): void
    {
        $event = $this->ereignis('/api/health', new ProblemException(429, 'Bitte warte kurz.', null, ['Retry-After' => '30']));

        new ProblemResponseListener()($event);

        $response = $event->getResponse();
        self::assertInstanceOf(Response::class, $response);
        self::assertSame(429, $response->getStatusCode());
        self::assertSame('application/problem+json', $response->headers->get('Content-Type'));
        self::assertSame('30', $response->headers->get('Retry-After'));
        self::assertSame(
            [
                'type' => 'about:blank',
                'title' => 'Too Many Requests',
                'status' => 429,
                'detail' => 'Bitte warte kurz.',
            ],
            json_decode((string) $response->getContent(), true, flags: \JSON_THROW_ON_ERROR),
        );
    }

    public function testGibtMeldungenFremderHttpFehlerNichtWeiter(): void
    {
        $event = $this->ereignis('/api/x', new TooManyRequestsHttpException(30, 'Meldung aus dem Framework mit /api/x'));

        new ProblemResponseListener()($event);

        $response = $event->getResponse();
        self::assertInstanceOf(Response::class, $response);
        self::assertSame(429, $response->getStatusCode());
        self::assertSame('30', $response->headers->get('Retry-After'));
        self::assertSame(
            [
                'type' => 'about:blank',
                'title' => 'Too Many Requests',
                'status' => 429,
            ],
            json_decode((string) $response->getContent(), true, flags: \JSON_THROW_ON_ERROR),
        );
    }

    public function testVerraetBeiUnerwartetenFehlernKeineEinzelheiten(): void
    {
        $event = $this->ereignis('/api/sync/push', new \RuntimeException('Geheimes Detail aus dem Inneren'));

        new ProblemResponseListener()($event);

        $response = $event->getResponse();
        self::assertInstanceOf(Response::class, $response);
        self::assertSame(500, $response->getStatusCode());
        self::assertSame('application/problem+json', $response->headers->get('Content-Type'));
        self::assertSame(
            [
                'type' => 'about:blank',
                'title' => 'Internal Server Error',
                'status' => 500,
            ],
            json_decode((string) $response->getContent(), true, flags: \JSON_THROW_ON_ERROR),
        );
    }

    public function testBehandeltAuchDieWurzelDerApi(): void
    {
        $event = $this->ereignis('/api', new NotFoundHttpException('Nicht gefunden.'));

        new ProblemResponseListener()($event);

        self::assertSame(404, $event->getResponse()?->getStatusCode());
    }

    public function testLaesstAnfragenAusserhalbDerApiUnberuehrt(): void
    {
        $event = $this->ereignis('/apibeispiel', new \RuntimeException('Fehler'));

        new ProblemResponseListener()($event);

        self::assertNull($event->getResponse());
    }

    public function testUeberlaesstRessourcenVonApiPlatformDessenFehlerbehandlung(): void
    {
        $event = $this->ereignis('/api/dinge', new \RuntimeException('Fehler'), ['_api_operation_name' => 'dinge_get']);

        new ProblemResponseListener()($event);

        self::assertNull($event->getResponse());
    }

    /**
     * @param array<string, string> $attribute
     */
    private function ereignis(string $pfad, \Throwable $fehler, array $attribute = []): ExceptionEvent
    {
        $request = Request::create($pfad);
        $request->attributes->add($attribute);

        return new ExceptionEvent(
            self::createStub(HttpKernelInterface::class),
            $request,
            HttpKernelInterface::MAIN_REQUEST,
            $fehler,
        );
    }
}
