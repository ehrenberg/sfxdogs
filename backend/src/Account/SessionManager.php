<?php

declare(strict_types=1);

namespace App\Account;

use App\Account\Entity\Account;
use App\Account\Entity\AccountSession;
use App\Shared\Problem\ProblemException;
use Doctrine\ORM\EntityManagerInterface;
use Psr\Clock\ClockInterface;
use Symfony\Component\DependencyInjection\Attribute\Autowire;
use Symfony\Component\HttpFoundation\Cookie;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Uid\Uuid;

final readonly class SessionManager
{
    public const string COOKIE = 'sfx_session';
    public const int DAYS_VALID = 90;
    private const string COOKIE_PATH = '/api';

    /**
     * @var list<string>
     */
    private array $adminEmails;

    public function __construct(
        private EntityManagerInterface $entityManager,
        private ClockInterface $clock,
        private LoginSecrets $secrets,
        #[Autowire(env: 'ADMIN_EMAILS')]
        string $adminEmails,
    ) {
        $this->adminEmails = array_values(array_filter(array_map(
            static fn (string $email): string => mb_strtolower(trim($email)),
            explode(',', $adminEmails),
        )));
    }

    public function start(Account $account, Request $request): Cookie
    {
        $token = $this->secrets->newToken();
        $expiresAt = $this->clock->now()->modify(\sprintf('+%d days', self::DAYS_VALID));
        $this->entityManager->persist(new AccountSession(
            Uuid::v7()->toRfc4122(),
            $account,
            $this->secrets->hashToken($token),
            $expiresAt,
        ));
        $this->entityManager->flush();

        return $this->cookie($token, $expiresAt, $request);
    }

    public function account(Request $request): ?Account
    {
        return $this->session($request)?->account();
    }

    public function requireAccount(Request $request): Account
    {
        return $this->account($request)
            ?? throw new ProblemException(Response::HTTP_UNAUTHORIZED, 'Du bist nicht angemeldet.');
    }

    public function requireAdmin(Request $request): Account
    {
        $account = $this->requireAccount($request);

        if (!$this->isAdmin($account)) {
            throw new ProblemException(Response::HTTP_FORBIDDEN, 'Dieser Bereich ist nur für die Pflege der App.');
        }

        return $account;
    }

    public function isAdmin(Account $account): bool
    {
        return \in_array($account->email(), $this->adminEmails, true);
    }

    public function end(Request $request): Cookie
    {
        $session = $this->session($request);

        if ($session instanceof AccountSession) {
            $this->entityManager->remove($session);
            $this->entityManager->flush();
        }

        return $this->cookie('', $this->clock->now()->modify('-1 day'), $request);
    }

    private function session(Request $request): ?AccountSession
    {
        $token = $request->cookies->getString(self::COOKIE);

        if ('' === $token) {
            return null;
        }

        $session = $this->entityManager->getRepository(AccountSession::class)
            ->findOneBy(['tokenHash' => $this->secrets->hashToken($token)]);

        return null !== $session && $session->isValid($this->clock->now()) ? $session : null;
    }

    private function cookie(string $token, \DateTimeImmutable $expiresAt, Request $request): Cookie
    {
        return Cookie::create(self::COOKIE, $token, $expiresAt, self::COOKIE_PATH, null, $request->isSecure(), true, false, Cookie::SAMESITE_STRICT);
    }
}
