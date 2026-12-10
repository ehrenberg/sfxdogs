<?php

declare(strict_types=1);

namespace App\Feedback;

use App\Feedback\Entity\Feedback;
use App\Shared\Http\JsonBody;
use App\Shared\Limit\RequestLimiter;
use App\Shared\Problem\ProblemException;
use Doctrine\ORM\EntityManagerInterface;
use Psr\Clock\ClockInterface;
use Symfony\Component\DependencyInjection\Attribute\Autowire;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Attribute\AsController;
use Symfony\Component\Mailer\MailerInterface;
use Symfony\Component\Mime\Email;
use Symfony\Component\RateLimiter\RateLimiterFactoryInterface;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Uid\Uuid;

#[AsController]
#[Route('/feedback', name: 'feedback', methods: ['POST'])]
final readonly class FeedbackController
{
    private const int MAX_MESSAGE_LENGTH = 2000;
    private const int MAX_VERSION_LENGTH = 20;
    private const int MAX_CONTACT_LENGTH = 254;
    private const int MAX_HONEYPOT_LENGTH = 500;
    private const string HONEYPOT = 'website';
    private const array LABELS = ['idea' => 'Idee', 'bug' => 'Fehler', 'praise' => 'Lob'];

    public function __construct(
        private EntityManagerInterface $entityManager,
        private MailerInterface $mailer,
        private ClockInterface $clock,
        private RequestLimiter $limiter,
        private RateLimiterFactoryInterface $feedbackClientLimiter,
        #[Autowire(env: 'MAILER_FROM')]
        private string $sender,
        #[Autowire(env: 'FEEDBACK_TO')]
        private string $recipient,
    ) {
    }

    public function __invoke(Request $request): Response
    {
        $body = JsonBody::of($request);
        $kind = $body->string('kind', 10);
        $message = $body->string('message', self::MAX_MESSAGE_LENGTH);
        $appVersion = $body->string('appVersion', self::MAX_VERSION_LENGTH);
        $contact = $body->optionalString('contact', self::MAX_CONTACT_LENGTH);
        $contact = '' === $contact ? null : $contact;

        if (!\in_array($kind, Feedback::KINDS, true)) {
            throw new ProblemException(Response::HTTP_UNPROCESSABLE_ENTITY, 'Wähle aus, worum es geht.');
        }

        if (null !== $contact && false === filter_var($contact, \FILTER_VALIDATE_EMAIL)) {
            throw new ProblemException(Response::HTTP_UNPROCESSABLE_ENTITY, 'Diese Mailadresse sieht nicht richtig aus. Schau noch einmal drauf.');
        }

        $this->limiter->consume($this->feedbackClientLimiter, $this->limiter->clientKey($request), 'Danke, das war schon einiges. Schick das nächste gern etwas später.');

        if ('' !== ($body->optionalString(self::HONEYPOT, self::MAX_HONEYPOT_LENGTH) ?? '')) {
            return new Response(status: Response::HTTP_NO_CONTENT);
        }

        $this->entityManager->persist(new Feedback(Uuid::v7()->toRfc4122(), $kind, $message, $appVersion, $contact, $this->clock->now()));
        $this->entityManager->flush();

        if ('' !== $this->recipient) {
            $this->mailer->send(
                new Email()
                    ->from($this->sender)
                    ->to($this->recipient)
                    ->subject(\sprintf('Feedback zu SFX Dogs: %s', self::LABELS[$kind]))
                    ->text(implode("\n", [
                        $message,
                        '',
                        \sprintf('Version: %s', $appVersion),
                        \sprintf('Antwort an: %s', $contact ?? 'nicht gewünscht'),
                    ])),
            );
        }

        return new Response(status: Response::HTTP_NO_CONTENT);
    }
}
