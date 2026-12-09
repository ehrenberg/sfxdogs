<?php

declare(strict_types=1);

namespace App\Tests\Unit\Health;

use App\Health\HealthController;
use Doctrine\DBAL\Connection;
use Doctrine\DBAL\Driver\PDO\Exception as PdoDriverException;
use Doctrine\DBAL\Exception\ConnectionException;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\TestCase;
use Symfony\Component\HttpKernel\Exception\ServiceUnavailableHttpException;

#[CoversClass(HealthController::class)]
final class HealthControllerTest extends TestCase
{
    public function testAntwortetMitStatusUndVersionWennDieDatenbankErreichbarIst(): void
    {
        $connection = $this->createMock(Connection::class);
        $connection->expects($this->once())->method('executeQuery')->with('SELECT 1');

        $response = new HealthController($connection, '1.2.3')();

        self::assertSame(200, $response->getStatusCode());
        self::assertSame('application/json', $response->headers->get('Content-Type'));
        self::assertJsonStringEqualsJsonString(
            '{"status":"ok","version":"1.2.3"}',
            (string) $response->getContent(),
        );
    }

    public function testWirftServiceUnavailableWennDieDatenbankNichtErreichbarIst(): void
    {
        $ursache = new ConnectionException(new PdoDriverException('Connection refused'), null);
        $connection = self::createStub(Connection::class);
        $connection->method('executeQuery')->willThrowException($ursache);

        try {
            new HealthController($connection, '1.2.3')();
            self::fail('Es wurde keine Ausnahme geworfen.');
        } catch (ServiceUnavailableHttpException $exception) {
            self::assertSame(503, $exception->getStatusCode());
            self::assertSame('Die Datenbank ist nicht erreichbar.', $exception->getMessage());
            self::assertSame($ursache, $exception->getPrevious());
        }
    }
}
