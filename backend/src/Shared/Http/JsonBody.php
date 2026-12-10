<?php

declare(strict_types=1);

namespace App\Shared\Http;

use App\Shared\Problem\ProblemException;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;

final readonly class JsonBody
{
    private const int MAX_DEPTH = 8;

    /**
     * @param array<array-key, mixed> $data
     */
    private function __construct(private array $data)
    {
    }

    public static function of(Request $request): self
    {
        try {
            $data = json_decode($request->getContent(), true, self::MAX_DEPTH, \JSON_THROW_ON_ERROR);
        } catch (\JsonException $exception) {
            throw new ProblemException(Response::HTTP_BAD_REQUEST, 'Die Anfrage ist kein gültiges JSON.', $exception);
        }

        if (!\is_array($data)) {
            throw new ProblemException(Response::HTTP_BAD_REQUEST, 'Die Anfrage ist kein gültiges JSON.');
        }

        return new self($data);
    }

    /**
     * @param array<array-key, mixed> $data
     */
    public static function ofArray(array $data): self
    {
        return new self($data);
    }

    public function string(string $key, int $maxLength): string
    {
        $value = $this->optionalString($key, $maxLength);

        if (null === $value || '' === $value) {
            throw new ProblemException(Response::HTTP_UNPROCESSABLE_ENTITY, \sprintf('Das Feld %s fehlt.', $key));
        }

        return $value;
    }

    public function optionalString(string $key, int $maxLength): ?string
    {
        $value = $this->data[$key] ?? null;

        if (null === $value) {
            return null;
        }

        if (!\is_string($value) || mb_strlen($value) > $maxLength) {
            throw new ProblemException(Response::HTTP_UNPROCESSABLE_ENTITY, \sprintf('Das Feld %s ist zu lang oder kein Text.', $key));
        }

        return trim($value);
    }

    public function integer(string $key): int
    {
        $value = $this->data[$key] ?? null;

        if (!\is_int($value)) {
            throw new ProblemException(Response::HTTP_UNPROCESSABLE_ENTITY, \sprintf('Das Feld %s ist keine ganze Zahl.', $key));
        }

        return $value;
    }

    public function boolean(string $key): bool
    {
        return true === ($this->data[$key] ?? false);
    }

    /**
     * @return list<self>
     */
    public function objects(string $key, int $maxItems): array
    {
        $value = $this->data[$key] ?? null;

        if (!\is_array($value) || !array_is_list($value) || \count($value) > $maxItems) {
            throw new ProblemException(Response::HTTP_UNPROCESSABLE_ENTITY, \sprintf('Das Feld %s ist keine Liste oder zu lang.', $key));
        }

        $objects = [];
        foreach ($value as $item) {
            if (!\is_array($item)) {
                throw new ProblemException(Response::HTTP_UNPROCESSABLE_ENTITY, \sprintf('Das Feld %s enthält ungültige Einträge.', $key));
            }
            $objects[] = new self($item);
        }

        return $objects;
    }

    /**
     * @return list<string>
     */
    public function strings(string $key, int $maxItems, int $maxLength): array
    {
        $value = $this->data[$key] ?? null;

        if (!\is_array($value) || !array_is_list($value) || \count($value) > $maxItems) {
            throw new ProblemException(Response::HTTP_UNPROCESSABLE_ENTITY, \sprintf('Das Feld %s ist keine Liste oder zu lang.', $key));
        }

        $strings = [];
        foreach ($value as $item) {
            if (!\is_string($item) || '' === trim($item) || mb_strlen($item) > $maxLength) {
                throw new ProblemException(Response::HTTP_UNPROCESSABLE_ENTITY, \sprintf('Das Feld %s enthält ungültige Einträge.', $key));
            }
            $strings[] = trim($item);
        }

        return $strings;
    }
}
