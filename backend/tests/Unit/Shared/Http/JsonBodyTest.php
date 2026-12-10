<?php

declare(strict_types=1);

namespace App\Tests\Unit\Shared\Http;

use App\Shared\Http\JsonBody;
use App\Shared\Problem\ProblemException;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\TestCase;

#[CoversClass(JsonBody::class)]
#[CoversClass(ProblemException::class)]
final class JsonBodyTest extends TestCase
{
    public function testLiestTexteWahrheitswerteUndListen(): void
    {
        $body = JsonBody::ofArray([
            'name' => '  Bruno ',
            'aktiv' => true,
            'zahl' => 3,
            'eintraege' => [['id' => 'a'], ['id' => 'b']],
            'optionen' => [' Ja ', 'Nein'],
        ]);

        self::assertSame('Bruno', $body->string('name', 10));
        self::assertNull($body->optionalString('fehlt', 10));
        self::assertTrue($body->boolean('aktiv'));
        self::assertSame(3, $body->integer('zahl'));
        self::assertFalse($body->boolean('name'));
        self::assertSame(['a', 'b'], array_map(static fn (JsonBody $entry): string => $entry->string('id', 5), $body->objects('eintraege', 2)));
        self::assertSame(['Ja', 'Nein'], $body->strings('optionen', 2, 10));
    }

    public function testLehntFalscheFormenAb(): void
    {
        $body = JsonBody::ofArray([
            'leer' => ' ',
            'lang' => 'zu lang',
            'liste' => [['id' => 'a'], 'text'],
            'karte' => ['a' => 'b'],
            'optionen' => ['Ja', ''],
        ]);

        foreach ([
            static fn (): string => $body->string('leer', 10),
            static fn (): string => $body->string('lang', 3),
            static fn (): int => $body->integer('lang'),
            static fn (): int => $body->integer('fehlt'),
            static fn (): array => $body->objects('liste', 5),
            static fn (): array => $body->objects('liste', 1),
            static fn (): array => $body->objects('karte', 5),
            static fn (): array => $body->objects('fehlt', 5),
            static fn (): array => $body->strings('optionen', 5, 10),
            static fn (): array => $body->strings('karte', 5, 10),
            static fn (): array => $body->strings('optionen', 1, 10),
        ] as $read) {
            try {
                $read();
                self::fail('Die Eingabe wurde angenommen.');
            } catch (ProblemException $exception) {
                self::assertSame(422, $exception->getStatusCode());
            }
        }
    }
}
