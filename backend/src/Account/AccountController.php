<?php

declare(strict_types=1);

namespace App\Account;

use App\Account\Entity\Account;
use App\Shared\Http\JsonBody;
use App\Shared\Limit\RequestLimiter;
use App\Shared\Problem\ProblemException;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Attribute\AsController;
use Symfony\Component\RateLimiter\RateLimiterFactoryInterface;
use Symfony\Component\Routing\Attribute\Route;

#[AsController]
#[Route('/account', name: 'account_')]
final readonly class AccountController
{
    private const int MAX_EMAIL_LENGTH = 254;
    private const int MAX_CODE_LENGTH = 12;
    private const int MAX_TOKEN_LENGTH = 128;
    private const int MAX_KEY_BUNDLE_LENGTH = 4000;
    private const string TOO_MANY = 'Das waren viele Versuche. Warte kurz, dann geht es wieder.';

    public function __construct(
        private LoginRequester $requester,
        private LoginVerifier $verifier,
        private SessionManager $sessions,
        private RequestLimiter $limiter,
        private EntityManagerInterface $entityManager,
        private RateLimiterFactoryInterface $loginEmailLimiter,
        private RateLimiterFactoryInterface $loginClientLimiter,
        private RateLimiterFactoryInterface $verifyClientLimiter,
    ) {
    }

    #[Route('/login', name: 'login', methods: ['POST'])]
    public function login(Request $request): Response
    {
        $email = LoginRequester::normalize(JsonBody::of($request)->string('email', self::MAX_EMAIL_LENGTH));
        $this->limiter->consume($this->loginClientLimiter, $this->limiter->clientKey($request), self::TOO_MANY);
        $this->limiter->consume($this->loginEmailLimiter, 'email:' . $email, self::TOO_MANY);
        $this->requester->request($email);

        return new Response(status: Response::HTTP_NO_CONTENT);
    }

    #[Route('/verify', name: 'verify', methods: ['POST'])]
    public function verify(Request $request): JsonResponse
    {
        $this->limiter->consume($this->verifyClientLimiter, $this->limiter->clientKey($request), self::TOO_MANY);
        $body = JsonBody::of($request);
        $token = $body->optionalString('token', self::MAX_TOKEN_LENGTH);
        $account = null !== $token && '' !== $token
            ? $this->verifier->byToken($token)
            : $this->verifier->byCode(
                $body->string('email', self::MAX_EMAIL_LENGTH),
                $body->string('code', self::MAX_CODE_LENGTH),
            );

        $response = new JsonResponse($this->describe($account));
        $response->headers->setCookie($this->sessions->start($account, $request));

        return $response;
    }

    #[Route('', name: 'show', methods: ['GET'])]
    public function show(Request $request): JsonResponse
    {
        return new JsonResponse($this->describe($this->sessions->requireAccount($request)));
    }

    #[Route('/key', name: 'key', methods: ['PUT'])]
    public function storeKey(Request $request): JsonResponse
    {
        $account = $this->sessions->requireAccount($request);

        if (null !== $account->keyBundle()) {
            throw new ProblemException(Response::HTTP_CONFLICT, 'Für dieses Konto gibt es schon einen Schlüssel.');
        }

        $account->storeKeyBundle(JsonBody::of($request)->string('keyBundle', self::MAX_KEY_BUNDLE_LENGTH));
        $this->entityManager->flush();

        return new JsonResponse($this->describe($account));
    }

    #[Route('/logout', name: 'logout', methods: ['POST'])]
    public function logout(Request $request): Response
    {
        $response = new Response(status: Response::HTTP_NO_CONTENT);
        $response->headers->setCookie($this->sessions->end($request));

        return $response;
    }

    #[Route('', name: 'delete', methods: ['DELETE'])]
    public function delete(Request $request): Response
    {
        $account = $this->sessions->requireAccount($request);
        $response = new Response(status: Response::HTTP_NO_CONTENT);
        $response->headers->setCookie($this->sessions->end($request));
        $this->entityManager->remove($account);
        $this->entityManager->flush();

        return $response;
    }

    /**
     * @return array{id: string, email: string, keyBundle: ?string, admin: bool}
     */
    private function describe(Account $account): array
    {
        return [
            'id' => $account->id(),
            'email' => $account->email(),
            'keyBundle' => $account->keyBundle(),
            'admin' => $this->sessions->isAdmin($account),
        ];
    }
}
