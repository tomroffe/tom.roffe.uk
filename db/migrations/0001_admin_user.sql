-- The only account. Nothing in the application can create another one.
INSERT INTO "user" ("id", "name", "email", "email_verified")
VALUES ('admin', 'Tom Roffe', 'admin@tom.roffe.uk', true)
ON CONFLICT DO NOTHING;
