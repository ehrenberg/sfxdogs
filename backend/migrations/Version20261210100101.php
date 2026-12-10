<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

final class Version20261210100101 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Konto, Anmeldung und Sitzungen';
    }

    public function up(Schema $schema): void
    {
        $this->addSql('CREATE TABLE account (key_bundle LONGTEXT DEFAULT NULL, sync_rev INT NOT NULL, id VARCHAR(36) NOT NULL, email VARCHAR(254) NOT NULL, created_at DATETIME NOT NULL, UNIQUE INDEX UNIQ_7D3656A4E7927C74 (email), PRIMARY KEY (id)) DEFAULT CHARACTER SET utf8mb4');
        $this->addSql('CREATE TABLE account_session (id VARCHAR(36) NOT NULL, token_hash VARCHAR(64) NOT NULL, expires_at DATETIME NOT NULL, account_id VARCHAR(36) NOT NULL, UNIQUE INDEX UNIQ_196FC19CB3BC57DA (token_hash), INDEX IDX_196FC19C9B6B5FBA (account_id), PRIMARY KEY (id)) DEFAULT CHARACTER SET utf8mb4');
        $this->addSql('CREATE TABLE login_challenge (used_at DATETIME DEFAULT NULL, attempts INT NOT NULL, id VARCHAR(36) NOT NULL, email VARCHAR(254) NOT NULL, code_hash VARCHAR(64) NOT NULL, token_hash VARCHAR(64) NOT NULL, expires_at DATETIME NOT NULL, UNIQUE INDEX UNIQ_B797A3A4B3BC57DA (token_hash), INDEX login_challenge_email (email, expires_at), PRIMARY KEY (id)) DEFAULT CHARACTER SET utf8mb4');
        $this->addSql('ALTER TABLE account_session ADD CONSTRAINT FK_196FC19C9B6B5FBA FOREIGN KEY (account_id) REFERENCES account (id) ON DELETE CASCADE');
    }

    public function down(Schema $schema): void
    {
        $this->addSql('ALTER TABLE account_session DROP FOREIGN KEY FK_196FC19C9B6B5FBA');
        $this->addSql('DROP TABLE account');
        $this->addSql('DROP TABLE account_session');
        $this->addSql('DROP TABLE login_challenge');
    }
}
