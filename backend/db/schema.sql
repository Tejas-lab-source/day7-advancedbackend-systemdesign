CREATE TABLE IF NOT EXISTS developers (
  id        INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name      TEXT NOT NULL,
  headline  TEXT NOT NULL,
  city      TEXT NOT NULL,
  email     TEXT NOT NULL UNIQUE,
  bio       TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS skills (
  id        INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name      TEXT NOT NULL UNIQUE,
  category  TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS projects (
  id            INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  developer_id  INT NOT NULL REFERENCES developers (id),
  title         TEXT NOT NULL,
  summary       TEXT NOT NULL,
  stars         INT NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS experience (
  id            INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  developer_id  INT NOT NULL REFERENCES developers (id),
  company       TEXT NOT NULL,
  role          TEXT NOT NULL,
  start_year    INT NOT NULL,
  end_year      INT
);

CREATE TABLE IF NOT EXISTS blog_posts (
  id            INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  developer_id  INT NOT NULL REFERENCES developers (id),
  title         TEXT NOT NULL,
  excerpt       TEXT NOT NULL,
  minutes       INT NOT NULL
);

-- Many-to-many links
CREATE TABLE IF NOT EXISTS developer_skills (
  developer_id  INT NOT NULL REFERENCES developers (id),
  skill_id      INT NOT NULL REFERENCES skills (id),
  PRIMARY KEY (developer_id, skill_id)
);

CREATE TABLE IF NOT EXISTS project_skills (
  project_id  INT NOT NULL REFERENCES projects (id),
  skill_id    INT NOT NULL REFERENCES skills (id),
  PRIMARY KEY (project_id, skill_id)
);

-- Every nested field looks rows up by its parent, so index those columns.
CREATE INDEX IF NOT EXISTS projects_by_developer ON projects (developer_id, id DESC);
CREATE INDEX IF NOT EXISTS experience_by_developer ON experience (developer_id);
CREATE INDEX IF NOT EXISTS posts_by_developer ON blog_posts (developer_id, id DESC);
CREATE INDEX IF NOT EXISTS developers_by_skill ON developer_skills (skill_id);
