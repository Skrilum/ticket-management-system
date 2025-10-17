<?php

// Генерируем хэш для пароля "admin123"
$password = 'admin123';
$hash = password_hash($password, PASSWORD_DEFAULT);

echo "Пароль: " . $password . "\n";
echo "Хэш: " . $hash . "\n";
echo "Проверка: " . (password_verify($password, $hash) ? 'OK' : 'FAIL') . "\n";