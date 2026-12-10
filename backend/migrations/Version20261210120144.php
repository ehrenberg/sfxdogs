<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

final class Version20261210120144 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Lernen aus Eingaben: Begriffe, Sichtungen und Geräte';
    }

    public function up(Schema $schema): void
    {
        $this->addSql('CREATE TABLE learning_contributor (entries INT NOT NULL, walks INT NOT NULL, dogs INT NOT NULL, app_version VARCHAR(40) NOT NULL, updated_at DATETIME NOT NULL, contributor VARCHAR(64) NOT NULL, PRIMARY KEY (contributor)) DEFAULT CHARACTER SET utf8mb4');
        $this->addSql('CREATE TABLE learning_sighting (id VARCHAR(36) NOT NULL, contributor VARCHAR(64) NOT NULL, seen_at DATETIME NOT NULL, term_id VARCHAR(36) NOT NULL, INDEX learning_sighting_contributor (contributor), UNIQUE INDEX learning_sighting_unique (term_id, contributor), INDEX IDX_4AE332EAE2C35FC (term_id), PRIMARY KEY (id)) DEFAULT CHARACTER SET utf8mb4');
        $this->addSql('CREATE TABLE learning_term (approved TINYINT NOT NULL, id VARCHAR(36) NOT NULL, kind VARCHAR(10) NOT NULL, text VARCHAR(120) NOT NULL, created_at DATETIME NOT NULL, UNIQUE INDEX learning_term_unique (kind, text), PRIMARY KEY (id)) DEFAULT CHARACTER SET utf8mb4');
        $this->addSql('ALTER TABLE learning_sighting ADD CONSTRAINT FK_4AE332EAE2C35FC FOREIGN KEY (term_id) REFERENCES learning_term (id) ON DELETE CASCADE');
    }

    public function down(Schema $schema): void
    {
        $this->addSql('ALTER TABLE learning_sighting DROP FOREIGN KEY FK_4AE332EAE2C35FC');
        $this->addSql('DROP TABLE learning_contributor');
        $this->addSql('DROP TABLE learning_sighting');
        $this->addSql('DROP TABLE learning_term');
    }
}
