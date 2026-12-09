<?php

declare(strict_types=1);

namespace App\Health;

use App\Shared\Problem\ProblemException;
use Doctrine\DBAL\Connection;
use Doctrine\DBAL\Exception as DatabaseException;
use Symfony\Component\DependencyInjection\Attribute\Autowire;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Attribute\AsController;
use Symfony\Component\Routing\Attribute\Route;

#[AsController]
#[Route('/health', name: 'health', methods: ['GET'])]
final readonly class HealthController
{
    public function __construct(
        private Connection $connection,
        #[Autowire(param: 'app.version')]
        private string $appVersion,
    ) {
    }

    public function __invoke(): JsonResponse
    {
        try {
            $this->connection->executeQuery('SELECT 1');
        } catch (DatabaseException $exception) {
            throw new ProblemException(Response::HTTP_SERVICE_UNAVAILABLE, 'Die Datenbank ist nicht erreichbar.', $exception);
        }

        return new JsonResponse(['status' => 'ok', 'version' => $this->appVersion]);
    }
}
