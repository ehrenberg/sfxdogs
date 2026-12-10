<?php

declare(strict_types=1);

namespace App\Learning;

use App\Shared\Http\JsonBody;
use App\Shared\Limit\RequestLimiter;
use App\Shared\Problem\ProblemException;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Attribute\AsController;
use Symfony\Component\RateLimiter\RateLimiterFactoryInterface;
use Symfony\Component\Routing\Attribute\Route;

#[AsController]
#[Route('/learning', name: 'learning_')]
final readonly class LearningController
{
    private const string ID_PATTERN = '/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/';
    private const array KINDS = ['tag', 'topic', 'aid', 'method'];
    private const int MAX_TERMS = 200;
    private const int MAX_TEXT_LENGTH = 120;
    private const int MAX_COUNT = 1_000_000;
    private const string LIMIT_DETAIL = 'Das waren viele Pakete. Warte kurz, dann geht es wieder.';

    public function __construct(
        private LearningStore $store,
        private RequestLimiter $limiter,
        private RateLimiterFactoryInterface $learningClientLimiter,
    ) {
    }

    #[Route('/packages', name: 'send', methods: ['POST'])]
    public function send(Request $request): Response
    {
        $body = JsonBody::of($request);
        $contributorId = $this->contributorId($body->string('contributorId', 36));
        $appVersion = $body->string('appVersion', 40);
        $terms = [];
        foreach ($body->objects('terms', self::MAX_TERMS) as $term) {
            $kind = $term->string('kind', 10);
            if (!\in_array($kind, self::KINDS, true)) {
                throw new ProblemException(Response::HTTP_UNPROCESSABLE_ENTITY, 'Diese Art von Begriff gibt es nicht.');
            }
            $label = (string) preg_replace('/\s+/u', ' ', $term->string('text', self::MAX_TEXT_LENGTH));
            $terms[] = ['kind' => $kind, 'text' => mb_strtolower($label), 'label' => $label];
        }
        $entries = $this->count($body, 'entries');
        $walks = $this->count($body, 'walks');
        $dogs = $this->count($body, 'dogs');
        $this->limiter->consume($this->learningClientLimiter, $this->limiter->clientKey($request), self::LIMIT_DETAIL);
        $this->store->record($contributorId, $terms, $entries, $walks, $dogs, $appVersion);

        return new Response(status: Response::HTTP_NO_CONTENT);
    }

    #[Route('/terms', name: 'terms', methods: ['GET'])]
    public function terms(Request $request): JsonResponse
    {
        $this->limiter->consume($this->learningClientLimiter, $this->limiter->clientKey($request), self::LIMIT_DETAIL);

        return new JsonResponse(['terms' => $this->store->approvedTerms()]);
    }

    #[Route('/packages/{contributorId}', name: 'forget', methods: ['DELETE'])]
    public function forget(Request $request, string $contributorId): Response
    {
        $this->limiter->consume($this->learningClientLimiter, $this->limiter->clientKey($request), self::LIMIT_DETAIL);
        $this->store->forget($this->contributorId($contributorId));

        return new Response(status: Response::HTTP_NO_CONTENT);
    }

    private function contributorId(string $candidate): string
    {
        if (1 !== preg_match(self::ID_PATTERN, $candidate)) {
            throw new ProblemException(Response::HTTP_UNPROCESSABLE_ENTITY, 'Die Kennung passt nicht.');
        }

        return $candidate;
    }

    private function count(JsonBody $body, string $key): int
    {
        $value = $body->integer($key);
        if ($value < 0 || $value > self::MAX_COUNT) {
            throw new ProblemException(Response::HTTP_UNPROCESSABLE_ENTITY, \sprintf('Das Feld %s liegt außerhalb des Erlaubten.', $key));
        }

        return $value;
    }
}
