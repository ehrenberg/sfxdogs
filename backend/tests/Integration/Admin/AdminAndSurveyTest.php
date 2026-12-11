<?php

declare(strict_types=1);

namespace App\Tests\Integration\Admin;

use App\Account\AccountController;
use App\Account\Entity\Account;
use App\Account\Entity\AccountSession;
use App\Account\Entity\LoginChallenge;
use App\Account\LoginRequester;
use App\Account\LoginSecrets;
use App\Account\LoginVerifier;
use App\Account\SessionManager;
use App\Admin\AdminController;
use App\Feedback\Entity\Feedback;
use App\Feedback\FeedbackController;
use App\Learning\Entity\LearningContributor;
use App\Learning\Entity\LearningSighting;
use App\Learning\Entity\LearningTerm;
use App\Learning\LearningController;
use App\Learning\LearningStore;
use App\Shared\Http\JsonBody;
use App\Shared\Limit\RequestLimiter;
use App\Survey\Entity\SurveyAnswer;
use App\Survey\Entity\SurveyQuestion;
use App\Survey\SurveyController;
use App\Tests\Integration\ApiTestCase;
use PHPUnit\Framework\Attributes\CoversClass;

#[CoversClass(AdminController::class)]
#[CoversClass(SurveyController::class)]
#[CoversClass(SurveyQuestion::class)]
#[CoversClass(SurveyAnswer::class)]
#[CoversClass(FeedbackController::class)]
#[CoversClass(Feedback::class)]
#[CoversClass(LearningController::class)]
#[CoversClass(LearningStore::class)]
#[CoversClass(LearningTerm::class)]
#[CoversClass(LearningSighting::class)]
#[CoversClass(LearningContributor::class)]
#[CoversClass(AccountController::class)]
#[CoversClass(Account::class)]
#[CoversClass(AccountSession::class)]
#[CoversClass(LoginChallenge::class)]
#[CoversClass(LoginRequester::class)]
#[CoversClass(LoginSecrets::class)]
#[CoversClass(LoginVerifier::class)]
#[CoversClass(SessionManager::class)]
#[CoversClass(JsonBody::class)]
#[CoversClass(RequestLimiter::class)]
final class AdminAndSurveyTest extends ApiTestCase
{
    private const array QUESTION = ['text' => 'Wie oft schreibst du etwas auf?', 'options' => ['Täglich', 'Ein paar Mal pro Woche', 'Selten']];

    public function testLaesstNurAdminsHinein(): void
    {
        foreach ([['GET', '/api/admin/overview'], ['GET', '/api/admin/feedback'], ['GET', '/api/admin/questions'], ['POST', '/api/admin/questions'], ['DELETE', '/api/admin/feedback/x'], ['DELETE', '/api/admin/questions/x'], ['PUT', '/api/admin/questions/x/active']] as [$method, $uri]) {
            $this->api($method, $uri, 'GET' === $method ? null : []);
            self::assertSame(401, $this->statusCode());
        }

        $this->signIn('basti@example.org');
        $problem = $this->api('GET', '/api/admin/feedback');
        self::assertSame(403, $this->statusCode());
        self::assertSame('Dieser Bereich ist nur für die Pflege der App.', $problem['detail'] ?? null);
        $this->api('POST', '/api/admin/questions', self::QUESTION);
        self::assertSame(403, $this->statusCode());
    }

    public function testZeigtInDerUebersichtNurZahlen(): void
    {
        $this->api('POST', '/api/feedback', ['kind' => 'idea', 'message' => 'Erstes', 'appVersion' => '0.1.0']);
        $this->api('POST', '/api/learning/packages', ['contributorId' => '0195f0c0-0000-4000-8000-000000000001', 'appVersion' => '0.1.0', 'terms' => [['kind' => 'aid', 'text' => 'Schleppleine'], ['kind' => 'tag', 'text' => 'Baustelle']], 'entries' => 3, 'walks' => 2, 'dogs' => 1]);
        $this->signIn('basti@example.org');
        $this->api('GET', '/api/admin/overview');
        self::assertSame(403, $this->statusCode());
        $this->signIn('admin@example.org');
        $this->api('POST', '/api/admin/questions', self::QUESTION);
        $terms = $this->api('GET', '/api/admin/learning')['terms'] ?? null;
        self::assertIsArray($terms);
        self::assertIsArray($terms[0] ?? null);
        $this->api('PUT', '/api/admin/learning/' . self::text($terms[0]['id'] ?? null) . '/approved', ['approved' => true]);

        self::assertSame([
            'accounts' => 2,
            'sessions' => 2,
            'syncRecords' => 0,
            'feedback' => 1,
            'questions' => 1,
            'answers' => 0,
            'contributors' => 1,
            'openTerms' => 1,
            'approvedTerms' => 1,
        ], $this->api('GET', '/api/admin/overview'));
    }

    public function testZeigtFeedbackNeuestesZuerstUndLoeschtEs(): void
    {
        self::mockTime('2026-12-10 10:00:00');
        $this->api('POST', '/api/feedback', ['kind' => 'idea', 'message' => 'Erstes', 'appVersion' => '0.1.0']);
        self::mockTime('2026-12-10 11:00:00');
        $this->api('POST', '/api/feedback', ['kind' => 'praise', 'message' => 'Zweites', 'appVersion' => '0.1.0', 'contact' => 'basti@example.org']);
        $this->signIn('admin@example.org');

        $list = $this->api('GET', '/api/admin/feedback')['feedback'] ?? null;
        self::assertIsArray($list);
        self::assertCount(2, $list);
        self::assertIsArray($list[0]);
        self::assertIsArray($list[1]);
        self::assertSame(['Zweites', 'praise', 'basti@example.org', '0.1.0'], [$list[0]['message'], $list[0]['kind'], $list[0]['contact'], $list[0]['appVersion']]);
        self::assertStringStartsWith('2026-12-10T11:00:00', self::text($list[0]['createdAt']));
        self::assertSame('Erstes', $list[1]['message']);

        $this->api('DELETE', '/api/admin/feedback/' . self::text($list[0]['id']));
        self::assertSame(204, $this->statusCode());
        $this->api('DELETE', '/api/admin/feedback/gibt-es-nicht');
        self::assertSame(204, $this->statusCode());
        self::assertCount(1, (array) ($this->api('GET', '/api/admin/feedback')['feedback'] ?? []));
    }

    public function testEineFrageWirdAngelegtFreigeschaltetBeantwortetUndGezaehlt(): void
    {
        $this->api('GET', '/api/survey/current');
        self::assertSame(204, $this->statusCode());

        $this->signIn('admin@example.org');
        $first = $this->api('POST', '/api/admin/questions', self::QUESTION);
        self::assertSame(201, $this->statusCode());
        self::assertFalse($first['active'] ?? null);
        self::assertSame([0, 0, 0], $first['counts'] ?? null);
        $second = $this->api('POST', '/api/admin/questions', ['text' => 'Hilft dir der Schnellcheck?', 'options' => ['Ja', 'Nein']]);
        $firstId = self::text($first['id'] ?? null);
        $secondId = self::text($second['id'] ?? null);

        $this->api('GET', '/api/survey/current');
        self::assertSame(204, $this->statusCode());
        $this->api('POST', '/api/survey/answers', ['questionId' => $firstId, 'option' => 0]);
        self::assertSame(404, $this->statusCode());

        $this->api('PUT', \sprintf('/api/admin/questions/%s/active', $secondId), ['active' => true]);
        $this->api('PUT', \sprintf('/api/admin/questions/%s/active', $firstId), ['active' => true]);
        self::assertSame(204, $this->statusCode());
        self::assertSame(['id' => $firstId] + self::QUESTION, $this->api('GET', '/api/survey/current'));

        $this->api('POST', '/api/account/logout');
        foreach ([0, 2, 2] as $option) {
            $this->api('POST', '/api/survey/answers', ['questionId' => $firstId, 'option' => $option]);
            self::assertSame(204, $this->statusCode());
        }
        $problem = $this->api('POST', '/api/survey/answers', ['questionId' => $firstId, 'option' => 3]);
        self::assertSame(422, $this->statusCode());
        self::assertSame('Diese Antwort gibt es bei der Frage nicht.', $problem['detail'] ?? null);
        $this->api('POST', '/api/survey/answers', ['questionId' => $firstId, 'option' => '1']);
        self::assertSame(422, $this->statusCode());
        $problem = $this->api('POST', '/api/survey/answers', ['questionId' => $secondId, 'option' => 0]);
        self::assertSame(404, $this->statusCode());
        self::assertSame('Diese Frage ist nicht mehr offen.', $problem['detail'] ?? null);
        $this->api('POST', '/api/survey/answers', ['questionId' => 'gibt-es-nicht', 'option' => 0]);
        self::assertSame(404, $this->statusCode());

        $this->signIn('admin@example.org');
        $questions = $this->api('GET', '/api/admin/questions')['questions'] ?? null;
        self::assertIsArray($questions);
        $byId = array_column($questions, null, 'id');
        $firstListed = self::map($byId[$firstId] ?? null);
        $secondListed = self::map($byId[$secondId] ?? null);
        self::assertSame([1, 0, 2], $firstListed['counts'] ?? null);
        self::assertTrue($firstListed['active'] ?? null);
        self::assertSame([0, 0], $secondListed['counts'] ?? null);
        self::assertFalse($secondListed['active'] ?? null);

        $this->api('PUT', \sprintf('/api/admin/questions/%s/active', $firstId), ['active' => false]);
        $this->api('GET', '/api/survey/current');
        self::assertSame(204, $this->statusCode());
        $this->api('PUT', '/api/admin/questions/gibt-es-nicht/active', ['active' => true]);
        self::assertSame(404, $this->statusCode());

        $this->api('DELETE', '/api/admin/questions/' . $firstId);
        self::assertSame(204, $this->statusCode());
        $this->api('DELETE', '/api/admin/questions/' . $firstId);
        self::assertSame(204, $this->statusCode());
        self::assertCount(1, (array) ($this->api('GET', '/api/admin/questions')['questions'] ?? []));
    }

    public function testEineFrageBrauchtTextUndZweiBisFuenfAntworten(): void
    {
        $this->signIn('admin@example.org');

        foreach ([
            ['options' => ['Nur eine']],
            ['options' => ['1', '2', '3', '4', '5', '6']],
            ['options' => ['Ja', '']],
            ['options' => 'Ja'],
            ['text' => ''],
            ['text' => str_repeat('a', 201)],
        ] as $broken) {
            $this->api('POST', '/api/admin/questions', $broken + self::QUESTION);
            self::assertSame(422, $this->statusCode());
        }

        self::assertSame('Eine Frage braucht mindestens zwei Antworten.', $this->api('POST', '/api/admin/questions', ['options' => ['Nur eine']] + self::QUESTION)['detail'] ?? null);
        self::assertSame([], $this->api('GET', '/api/admin/questions')['questions'] ?? null);
    }

    public function testBegrenztAntwortenJeGeraet(): void
    {
        $this->signIn('admin@example.org');
        $id = self::text($this->api('POST', '/api/admin/questions', self::QUESTION)['id'] ?? null);
        $this->api('PUT', \sprintf('/api/admin/questions/%s/active', $id), ['active' => true]);

        for ($attempt = 0; $attempt < 20; ++$attempt) {
            $this->api('POST', '/api/survey/answers', ['questionId' => $id, 'option' => 1]);
        }
        self::assertSame(204, $this->statusCode());
        $this->api('POST', '/api/survey/answers', ['questionId' => $id, 'option' => 1]);
        self::assertSame(429, $this->statusCode());
    }
}
