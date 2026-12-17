-- ============================================================
-- Mini-Prontuario - Esquema do banco
-- Vocabulario inspirado em HL7 FHIR (Patient, Encounter)
-- ============================================================

-- A ordem do DROP importa: filho antes do pai (chave estrangeira).
DROP TABLE IF EXISTS encounters;
DROP TABLE IF EXISTS patients;

-- ------------------------------------------------------------
-- patients  ->  o paciente cadastrado no prontuario
-- ------------------------------------------------------------
CREATE TABLE patients (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  name        TEXT    NOT NULL,
  birth_date  TEXT    NOT NULL,            -- ISO 8601: AAAA-MM-DD
  national_id TEXT    NOT NULL UNIQUE,     -- Cartao Nacional de Saude (CNS)
  active      INTEGER NOT NULL DEFAULT 1   -- SQLite nao tem BOOLEAN: 0 ou 1
);

-- ------------------------------------------------------------
-- encounters  ->  um atendimento (consulta) de um paciente
--
-- Um atendimento nao existe sozinho: patient_id e NOT NULL e aponta
-- para patients(id). ON DELETE CASCADE: se o paciente for apagado,
-- seus atendimentos vao junto (nao ficam orfaos).
-- ------------------------------------------------------------
CREATE TABLE encounters (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  patient_id      INTEGER NOT NULL,
  started_at      TEXT    NOT NULL,   -- ISO 8601: AAAA-MM-DDTHH:MM
  chief_complaint TEXT    NOT NULL,   -- queixa principal
  notes           TEXT,               -- conduta (opcional): NULL = ainda nao existe
  FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE
);

-- A tela de detalhe sempre busca "os atendimentos DESTE paciente".
-- O indice evita varrer a tabela inteira a cada consulta.
CREATE INDEX idx_encounters_patient ON encounters(patient_id, started_at);
