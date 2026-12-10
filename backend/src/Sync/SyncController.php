<?php

declare(strict_types=1);

namespace App\Sync;

use App\Account\SessionManager;
use App\Shared\Http\JsonBody;
use App\Shared\Limit\RequestLimiter;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpKernel\Attribute\AsController;
use Symfony\Component\RateLimiter\RateLimiterFactoryInterface;
use Symfony\Component\Routing\Attribute\Route;

#[AsController]
#[Route('/sync', name: 'sync_')]
final readonly class SyncController
{
    private const string TOO_MANY = 'Der Abgleich läuft gerade sehr oft. Er geht gleich von selbst weiter.';

    public function __construct(
        private SessionManager $sessions,
        private SyncStore $store,
        private RequestLimiter $limiter,
        private RateLimiterFactoryInterface $syncAccountLimiter,
    ) {
    }

    #[Route('/push', name: 'push', methods: ['POST'])]
    public function push(Request $request): JsonResponse
    {
        $account = $this->sessions->requireAccount($request);
        $this->limiter->consume($this->syncAccountLimiter, 'sync:' . $account->id(), self::TOO_MANY);

        return new JsonResponse($this->store->push($account, JsonBody::of($request)->objects('records', SyncStore::PAGE_SIZE)));
    }

    #[Route('/pull', name: 'pull', methods: ['GET'])]
    public function pull(Request $request): JsonResponse
    {
        $account = $this->sessions->requireAccount($request);
        $this->limiter->consume($this->syncAccountLimiter, 'sync:' . $account->id(), self::TOO_MANY);

        return new JsonResponse($this->store->pull($account, max(0, $request->query->getInt('since'))));
    }

    #[Route('/tables/{table}', name: 'forget_table', methods: ['DELETE'])]
    public function forgetTable(Request $request, string $table): JsonResponse
    {
        $account = $this->sessions->requireAccount($request);
        $this->limiter->consume($this->syncAccountLimiter, 'sync:' . $account->id(), self::TOO_MANY);

        return new JsonResponse(['deleted' => $this->store->forgetTable($account, $table)]);
    }
}
