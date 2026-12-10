<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

final class Version20261210100407 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Verschlüsselte Datensätze für den Abgleich';
    }

    public function up(Schema $schema): void
    {
        $this->addSql('CREATE TABLE sync_record (table_name VARCHAR(40) NOT NULL, record_id VARCHAR(36) NOT NULL, rev INT NOT NULL, updated_at VARCHAR(24) NOT NULL, device_id VARCHAR(36) NOT NULL, deleted TINYINT NOT NULL, payload MEDIUMTEXT NOT NULL, account_id VARCHAR(36) NOT NULL, INDEX sync_record_rev (account_id, rev), INDEX IDX_33B5714E9B6B5FBA (account_id), PRIMARY KEY (account_id, table_name, record_id)) DEFAULT CHARACTER SET utf8mb4');
        $this->addSql('ALTER TABLE sync_record ADD CONSTRAINT FK_33B5714E9B6B5FBA FOREIGN KEY (account_id) REFERENCES account (id) ON DELETE CASCADE');
    }

    public function down(Schema $schema): void
    {
        $this->addSql('ALTER TABLE sync_record DROP FOREIGN KEY FK_33B5714E9B6B5FBA');
        $this->addSql('DROP TABLE sync_record');
    }
}
