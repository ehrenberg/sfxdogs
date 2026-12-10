<?php

declare(strict_types=1);

namespace App\Account;

use App\Account\Entity\Account;
use App\Account\Entity\LoginChallenge;
use App\Shared\Problem\ProblemException;
use Doctrine\ORM\EntityManagerInterface;
use Psr\Clock\ClockInterface;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Uid\Uuid;

final readonly class LoginVerifier
{
    public function __construct(
        private EntityManagerInterface $entityManager,
        private ClockInterface $clock,
        private LoginSecrets $secrets,
    ) {
    }

    public function byCode(string $email, string $code): Account
    {
        $now = $this->clock->now();
        $challenge = $this->entityManager->getRepository(LoginChallenge::class)
            ->findOneBy(['email' => LoginRequester::normalize($email)]);

        if (null === $challenge || !$challenge->isOpen($now)) {
            throw $this->rejected();
        }

        $matches = $challenge->matchesCode($this->secrets->hashCode($challenge->id(), $code));
        $this->entityManager->flush();

        if (!$matches) {
            throw $this->rejected();
        }

        return $this->accept($challenge, $now);
    }

    public function byToken(string $token): Account
    {
        $now = $this->clock->now();
        $challenge = $this->entityManager->getRepository(LoginChallenge::class)
            ->findOneBy(['tokenHash' => $this->secrets->hashToken($token)]);

        if (null === $challenge || !$challenge->isOpen($now)) {
            throw $this->rejected();
        }

        return $this->accept($challenge, $now);
    }

    private function accept(LoginChallenge $challenge, \DateTimeImmutable $now): Account
    {
        $challenge->use($now);
        $accounts = $this->entityManager->getRepository(Account::class);
        $account = $accounts->findOneBy(['email' => $challenge->email()]);

        if (null === $account) {
            $account = new Account(Uuid::v7()->toRfc4122(), $challenge->email(), $now);
            $this->entityManager->persist($account);
        }

        $this->entityManager->flush();

        return $account;
    }

    private function rejected(): ProblemException
    {
        return new ProblemException(Response::HTTP_UNAUTHORIZED, 'Der Code passt nicht oder ist abgelaufen. Fordere einfach einen neuen an.');
    }
}
