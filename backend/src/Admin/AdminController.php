<?php

declare(strict_types=1);

namespace App\Admin;

use App\Account\Entity\Account;
use App\Account\Entity\AccountSession;
use App\Account\SessionManager;
use App\Feedback\Entity\Feedback;
use App\Learning\LearningStore;
use App\Shared\Http\JsonBody;
use App\Shared\Problem\ProblemException;
use App\Survey\Entity\SurveyAnswer;
use App\Survey\Entity\SurveyQuestion;
use App\Sync\Entity\SyncRecord;
use Doctrine\ORM\EntityManagerInterface;
use Psr\Clock\ClockInterface;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Attribute\AsController;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Uid\Uuid;

#[AsController]
#[Route('/admin', name: 'admin_')]
final readonly class AdminController
{
    private const int FEEDBACK_LIMIT = 100;
    private const int MAX_TEXT_LENGTH = 200;
    private const int MIN_OPTIONS = 2;
    private const int MAX_OPTIONS = 5;
    private const int MAX_OPTION_LENGTH = 60;
    private const int MAX_LABEL_LENGTH = 120;

    public function __construct(
        private SessionManager $sessions,
        private EntityManagerInterface $entityManager,
        private ClockInterface $clock,
        private LearningStore $learning,
    ) {
    }

    #[Route('/overview', name: 'overview', methods: ['GET'])]
    public function overview(Request $request): JsonResponse
    {
        $this->sessions->requireAdmin($request);
        $terms = $this->learning->visibleTerms();
        $approved = $this->learning->approvedCount();

        return new JsonResponse([
            'accounts' => $this->entityManager->getRepository(Account::class)->count(),
            'sessions' => $this->entityManager->getRepository(AccountSession::class)->count(),
            'syncRecords' => $this->entityManager->getRepository(SyncRecord::class)->count(),
            'feedback' => $this->entityManager->getRepository(Feedback::class)->count(),
            'questions' => $this->entityManager->getRepository(SurveyQuestion::class)->count(),
            'answers' => $this->entityManager->getRepository(SurveyAnswer::class)->count(),
            'contributors' => $this->learning->contributorCount(),
            'openTerms' => \count($terms) - $approved,
            'approvedTerms' => $approved,
        ]);
    }

    #[Route('/feedback', name: 'feedback', methods: ['GET'])]
    public function feedback(Request $request): JsonResponse
    {
        $this->sessions->requireAdmin($request);
        $entries = $this->entityManager->getRepository(Feedback::class)->findBy([], ['createdAt' => 'DESC', 'id' => 'DESC'], self::FEEDBACK_LIMIT);

        return new JsonResponse(['feedback' => array_map(static fn (Feedback $entry): array => $entry->describe(), $entries)]);
    }

    #[Route('/feedback/{id}', name: 'feedback_delete', methods: ['DELETE'])]
    public function deleteFeedback(Request $request, string $id): Response
    {
        $this->sessions->requireAdmin($request);
        $entry = $this->entityManager->find(Feedback::class, $id);

        if ($entry instanceof Feedback) {
            $this->entityManager->remove($entry);
            $this->entityManager->flush();
        }

        return new Response(status: Response::HTTP_NO_CONTENT);
    }

    #[Route('/questions', name: 'questions', methods: ['GET'])]
    public function questions(Request $request): JsonResponse
    {
        $this->sessions->requireAdmin($request);
        /** @var list<array{question: string, optionIndex: int, answers: int|numeric-string}> $rows */
        $rows = $this->entityManager->createQuery('SELECT IDENTITY(answer.question) AS question, answer.optionIndex AS optionIndex, COUNT(answer.id) AS answers FROM ' . SurveyAnswer::class . ' answer GROUP BY answer.question, answer.optionIndex')->getArrayResult();
        $counts = [];
        foreach ($rows as $row) {
            $counts[$row['question']][$row['optionIndex']] = (int) $row['answers'];
        }
        $questions = $this->entityManager->getRepository(SurveyQuestion::class)->findBy([], ['createdAt' => 'DESC', 'id' => 'DESC']);

        return new JsonResponse(['questions' => array_map(
            static fn (SurveyQuestion $question): array => $question->describeWithCounts($counts[$question->id()] ?? []),
            $questions,
        )]);
    }

    #[Route('/questions', name: 'question_create', methods: ['POST'])]
    public function createQuestion(Request $request): JsonResponse
    {
        $this->sessions->requireAdmin($request);
        $body = JsonBody::of($request);
        $options = $body->strings('options', self::MAX_OPTIONS, self::MAX_OPTION_LENGTH);

        if (\count($options) < self::MIN_OPTIONS) {
            throw new ProblemException(Response::HTTP_UNPROCESSABLE_ENTITY, 'Eine Frage braucht mindestens zwei Antworten.');
        }

        $question = new SurveyQuestion(Uuid::v7()->toRfc4122(), $body->string('text', self::MAX_TEXT_LENGTH), $options, $this->clock->now());
        $this->entityManager->persist($question);
        $this->entityManager->flush();

        return new JsonResponse($question->describeWithCounts([]), Response::HTTP_CREATED);
    }

    #[Route('/questions/{id}/active', name: 'question_active', methods: ['PUT'])]
    public function setActive(Request $request, string $id): Response
    {
        $this->sessions->requireAdmin($request);
        $active = JsonBody::of($request)->boolean('active');
        $repository = $this->entityManager->getRepository(SurveyQuestion::class);
        $question = $repository->find($id);

        if (!$question instanceof SurveyQuestion) {
            throw new ProblemException(Response::HTTP_NOT_FOUND, 'Diese Frage gibt es nicht.');
        }

        if ($active) {
            foreach ($repository->findBy(['active' => true]) as $other) {
                $other->setActive(false);
            }
        }

        $question->setActive($active);
        $this->entityManager->flush();

        return new Response(status: Response::HTTP_NO_CONTENT);
    }

    #[Route('/questions/{id}', name: 'question_delete', methods: ['DELETE'])]
    public function deleteQuestion(Request $request, string $id): Response
    {
        $this->sessions->requireAdmin($request);
        $question = $this->entityManager->find(SurveyQuestion::class, $id);

        if ($question instanceof SurveyQuestion) {
            $this->entityManager->remove($question);
            $this->entityManager->flush();
        }

        return new Response(status: Response::HTTP_NO_CONTENT);
    }

    #[Route('/learning', name: 'learning', methods: ['GET'])]
    public function learning(Request $request): JsonResponse
    {
        $this->sessions->requireAdmin($request);

        return new JsonResponse([
            'visibleFrom' => LearningStore::VISIBLE_FROM_DEVICES,
            'contributors' => $this->learning->contributorCount(),
            'terms' => $this->learning->visibleTerms(),
        ]);
    }

    #[Route('/learning/{id}/approved', name: 'learning_approved', methods: ['PUT'])]
    public function approveTerm(Request $request, string $id): Response
    {
        $this->sessions->requireAdmin($request);

        if (!$this->learning->setApproved($id, JsonBody::of($request)->boolean('approved'))) {
            throw new ProblemException(Response::HTTP_NOT_FOUND, 'Diesen Begriff gibt es nicht.');
        }

        return new Response(status: Response::HTTP_NO_CONTENT);
    }

    #[Route('/learning/{id}/label', name: 'learning_label', methods: ['PUT'])]
    public function labelTerm(Request $request, string $id): Response
    {
        $this->sessions->requireAdmin($request);
        $label = (string) preg_replace('/\s+/u', ' ', JsonBody::of($request)->string('label', self::MAX_LABEL_LENGTH));

        if (!$this->learning->setLabel($id, $label)) {
            throw new ProblemException(Response::HTTP_NOT_FOUND, 'Diesen Begriff gibt es nicht.');
        }

        return new Response(status: Response::HTTP_NO_CONTENT);
    }
}
