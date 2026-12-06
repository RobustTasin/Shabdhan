BEGIN;

ALTER TABLE users ALTER COLUMN role DROP DEFAULT;
ALTER TYPE user_role RENAME TO user_role_with_entity_owner;
CREATE TYPE user_role AS ENUM ('USER', 'MODERATOR', 'ADMIN', 'SUPER_USER');

UPDATE users
SET role = 'USER'
WHERE role::text = 'ENTITY_OWNER';

ALTER TABLE users
  ALTER COLUMN role TYPE user_role
  USING role::text::user_role;

ALTER TABLE users ALTER COLUMN role SET DEFAULT 'USER';
DROP TYPE user_role_with_entity_owner;

COMMIT;
