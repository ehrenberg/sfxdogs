<?php

declare(strict_types=1);

namespace App\Shared\Problem;

use Symfony\Component\EventDispatcher\Attribute\AsEventListener;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Event\ExceptionEvent;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;
use Symfony\Component\HttpKernel\KernelEvents;

#[AsEventListener(event: KernelEvents::EXCEPTION, priority: -64)]
final readonly class ProblemResponseListener
{
    private const string API_ROOT = '/api';
    private const string API_PLATFORM_OPERATION = '_api_operation_name';

    public function __invoke(ExceptionEvent $event): void
    {
        $request = $event->getRequest();
        $path = $request->getPathInfo();

        if (self::API_ROOT !== $path && !str_starts_with($path, self::API_ROOT . '/')) {
            return;
        }

        if ($request->attributes->has(self::API_PLATFORM_OPERATION)) {
            return;
        }

        $exception = $event->getThrowable();
        $status = Response::HTTP_INTERNAL_SERVER_ERROR;
        $headers = [];
        $problem = ['type' => 'about:blank'];

        if ($exception instanceof HttpExceptionInterface) {
            $status = $exception->getStatusCode();
            $headers = $exception->getHeaders();
        }

        $problem['title'] = Response::$statusTexts[$status] ?? 'Error';
        $problem['status'] = $status;

        if ($exception instanceof HttpExceptionInterface && '' !== $exception->getMessage()) {
            $problem['detail'] = $exception->getMessage();
        }

        $event->setResponse(new JsonResponse(
            $problem,
            $status,
            [...$headers, 'Content-Type' => 'application/problem+json'],
        ));
    }
}
