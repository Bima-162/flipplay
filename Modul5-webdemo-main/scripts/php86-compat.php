<?php

$root = dirname(__DIR__);

$replace = [
    'vendor/laravel/framework/src/Illuminate/Foundation/Bootstrap/HandleExceptions.php' => [
        'error_reporting(-1);' => 'error_reporting(E_ALL & ~E_DEPRECATED & ~E_USER_DEPRECATED);',
    ],
];

foreach ($replace as $relativePath => $replacements) {
    $path = $root.'/'.$relativePath;
    $contents = file_get_contents($path);

    foreach ($replacements as $search => $replacement) {
        $contents = str_replace($search, $replacement, $contents);
    }

    file_put_contents($path, $contents);
}

$sessionMethods = <<<'PHP'
    public function create_sid(): string
    {
        return bin2hex(random_bytes(20));
    }

    public function validateId(string $sessionId): bool
    {
        return true;
    }

    public function updateTimestamp(string $sessionId, int $maxLifetime): bool
    {
        return true;
    }

PHP;

$sessionHandlers = [
    'DatabaseSessionHandler.php',
    'NullSessionHandler.php',
    'ArraySessionHandler.php',
    'FileSessionHandler.php',
    'CacheBasedSessionHandler.php',
    'CookieSessionHandler.php',
];

foreach ($sessionHandlers as $filename) {
    $path = $root.'/vendor/laravel/framework/src/Illuminate/Session/'.$filename;
    $contents = file_get_contents($path);

    if (!str_contains($contents, 'function create_sid')) {
        $contents = preg_replace(
            '/(class\s+\w+[^\n]*\n\{)\n/',
            '$1'."\n".$sessionMethods,
            $contents,
            1
        );
        file_put_contents($path, $contents);
    }
}
