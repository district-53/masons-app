package main

import "testing"

func TestLoadConfig(t *testing.T) {
	t.Setenv("SMTP_HOST", "mailpit")
	t.Setenv("SMTP_PORT", "1025")
	t.Setenv("MAIL_FROM", "masons@example.com")

	want := Config{SMTPHost: "mailpit", SMTPPort: "1025", From: "masons@example.com"}
	if got := loadConfig(); got != want {
		t.Errorf("loadConfig() = %+v, want %+v", got, want)
	}
}
