<?php
$password = 'admin123';
$hash = '$2y$12$o.UzZ9BZG3WUtUAxi0XQi.Tko1hZArjA7NokfiJzvP.rPRFeVgEaO';

echo "Проверка пароля: " . (password_verify($password, $hash) ? 'OK' : 'FAIL') . "\n";