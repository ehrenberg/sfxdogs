<?php

declare(strict_types=1);

namespace App\Account;

use App\Account\Entity\LoginChallenge;
use App\Shared\Problem\ProblemException;
use Doctrine\ORM\EntityManagerInterface;
use Psr\Clock\ClockInterface;
use Symfony\Component\DependencyInjection\Attribute\Autowire;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Mailer\MailerInterface;
use Symfony\Component\Mime\Email;
use Symfony\Component\Uid\Uuid;

final readonly class LoginRequester
{
    public const int MINUTES_VALID = 15;
    private const int MAX_EMAIL_LENGTH = 254;

    public function __construct(
        private EntityManagerInterface $entityManager,
        private MailerInterface $mailer,
        private ClockInterface $clock,
        private LoginSecrets $secrets,
        #[Autowire(env: 'APP_URI')]
        private string $appUri,
        #[Autowire(env: 'MAILER_FROM')]
        private string $sender,
    ) {
    }

    public static function normalize(string $email): string
    {
        $normalized = mb_strtolower(trim($email));

        if (mb_strlen($normalized) > self::MAX_EMAIL_LENGTH || false === filter_var($normalized, \FILTER_VALIDATE_EMAIL)) {
            throw new ProblemException(Response::HTTP_UNPROCESSABLE_ENTITY, 'Diese Mailadresse sieht nicht richtig aus. Schau noch einmal drauf.');
        }

        return $normalized;
    }

    public function request(string $email): void
    {
        $address = self::normalize($email);
        $now = $this->clock->now();
        $this->entityManager->createQuery('DELETE FROM ' . LoginChallenge::class . ' challenge WHERE challenge.email = :email OR challenge.expiresAt < :now')
            ->setParameter('email', $address)
            ->setParameter('now', $now)
            ->execute();

        $id = Uuid::v7()->toRfc4122();
        $code = $this->secrets->newCode();
        $token = $this->secrets->newToken();
        $this->entityManager->persist(new LoginChallenge(
            $id,
            $address,
            $this->secrets->hashCode($id, $code),
            $this->secrets->hashToken($token),
            $now->modify(\sprintf('+%d minutes', self::MINUTES_VALID)),
        ));
        $this->entityManager->flush();

        $this->mailer->send(
            new Email()
                ->from($this->sender)
                ->to($address)
                ->subject(\sprintf('Dein Code für SFX Dogs: %s', $code))
                ->text(implode("\n", [
                    'Hallo,',
                    '',
                    \sprintf('dein Code für SFX Dogs ist %s.', $code),
                    '',
                    'Oder tippe auf diesen Link:',
                    \sprintf('%s/konto/bestaetigen#token=%s', rtrim($this->appUri, '/'), $token),
                    '',
                    \sprintf('Beides gilt %d Minuten und nur einmal.', self::MINUTES_VALID),
                    'Wenn du das nicht warst, kannst du diese Mail einfach löschen.',
                    '',
                    'SFX Dogs',
                ])),
        );
    }
}
