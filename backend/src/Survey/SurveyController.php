<?php

declare(strict_types=1);

namespace App\Survey;

use App\Shared\Http\JsonBody;
use App\Shared\Limit\RequestLimiter;
use App\Shared\Problem\ProblemException;
use App\Survey\Entity\SurveyAnswer;
use App\Survey\Entity\SurveyQuestion;
use Doctrine\ORM\EntityManagerInterface;
use Psr\Clock\ClockInterface;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Attribute\AsController;
use Symfony\Component\RateLimiter\RateLimiterFactoryInterface;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Uid\Uuid;

#[AsController]
#[Route('/survey', name: 'survey_')]
final readonly class SurveyController
{
    private const int ID_LENGTH = 36;

    public function __construct(
        private EntityManagerInterface $entityManager,
        private ClockInterface $clock,
        private RequestLimiter $limiter,
        private RateLimiterFactoryInterface $surveyClientLimiter,
    ) {
    }

    #[Route('/current', name: 'current', methods: ['GET'])]
    public function current(): Response
    {
        $question = $this->entityManager->getRepository(SurveyQuestion::class)->findOneBy(['active' => true]);

        return $question instanceof SurveyQuestion
            ? new JsonResponse($question->describe())
            : new Response(status: Response::HTTP_NO_CONTENT);
    }

    #[Route('/answers', name: 'answer', methods: ['POST'])]
    public function answer(Request $request): Response
    {
        $body = JsonBody::of($request);
        $questionId = $body->string('questionId', self::ID_LENGTH);
        $option = $body->integer('option');
        $this->limiter->consume($this->surveyClientLimiter, $this->limiter->clientKey($request), 'Das waren viele Antworten. Warte kurz, dann geht es wieder.');
        $question = $this->entityManager->find(SurveyQuestion::class, $questionId);

        if (!$question instanceof SurveyQuestion || !$question->isActive()) {
            throw new ProblemException(Response::HTTP_NOT_FOUND, 'Diese Frage ist nicht mehr offen.');
        }

        if (!$question->hasOption($option)) {
            throw new ProblemException(Response::HTTP_UNPROCESSABLE_ENTITY, 'Diese Antwort gibt es bei der Frage nicht.');
        }

        $this->entityManager->persist(new SurveyAnswer(Uuid::v7()->toRfc4122(), $question, $option, $this->clock->now()));
        $this->entityManager->flush();

        return new Response(status: Response::HTTP_NO_CONTENT);
    }
}
