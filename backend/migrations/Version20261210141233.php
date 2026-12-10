<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

final class Version20261210141233 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Lernen aus Eingaben: Schreibweise eines Begriffs';
    }

    public function up(Schema $schema): void
    {
        $this->addSql('ALTER TABLE learning_term ADD label VARCHAR(120) DEFAULT \'\' NOT NULL');
    }

    public function down(Schema $schema): void
    {
        $this->addSql('ALTER TABLE learning_term DROP label');
    }
}
