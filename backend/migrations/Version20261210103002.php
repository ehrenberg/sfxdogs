<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

final class Version20261210103002 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Feedback, Mini Fragen und Antworten';
    }

    public function up(Schema $schema): void
    {
        $this->addSql('CREATE TABLE feedback (id VARCHAR(36) NOT NULL, kind VARCHAR(10) NOT NULL, message LONGTEXT NOT NULL, app_version VARCHAR(20) NOT NULL, contact VARCHAR(254) DEFAULT NULL, created_at DATETIME NOT NULL, INDEX feedback_created (created_at), PRIMARY KEY (id)) DEFAULT CHARACTER SET utf8mb4');
        $this->addSql('CREATE TABLE survey_answer (id VARCHAR(36) NOT NULL, option_index INT NOT NULL, created_at DATETIME NOT NULL, question_id VARCHAR(36) NOT NULL, INDEX IDX_F2D382491E27F6BF (question_id), PRIMARY KEY (id)) DEFAULT CHARACTER SET utf8mb4');
        $this->addSql('CREATE TABLE survey_question (active TINYINT NOT NULL, id VARCHAR(36) NOT NULL, text VARCHAR(200) NOT NULL, options JSON NOT NULL, created_at DATETIME NOT NULL, PRIMARY KEY (id)) DEFAULT CHARACTER SET utf8mb4');
        $this->addSql('ALTER TABLE survey_answer ADD CONSTRAINT FK_F2D382491E27F6BF FOREIGN KEY (question_id) REFERENCES survey_question (id) ON DELETE CASCADE');
    }

    public function down(Schema $schema): void
    {
        $this->addSql('ALTER TABLE survey_answer DROP FOREIGN KEY FK_F2D382491E27F6BF');
        $this->addSql('DROP TABLE feedback');
        $this->addSql('DROP TABLE survey_answer');
        $this->addSql('DROP TABLE survey_question');
    }
}
