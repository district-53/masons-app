package main

import (
	"bufio"
	"fmt"
	"net"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

// fakeMailServer accepts one email and sends its text to the channel.
func fakeMailServer(t *testing.T) (Config, <-chan string) {
	t.Helper()

	listener, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { listener.Close() })

	received := make(chan string, 1)
	go func() {
		conn, err := listener.Accept()
		if err != nil {
			return
		}
		defer conn.Close()

		fmt.Fprint(conn, "220 test\r\n")
		var email strings.Builder
		inData := false
		lines := bufio.NewScanner(conn)
		for lines.Scan() {
			line := lines.Text()
			switch {
			case inData && line == ".":
				inData = false
				received <- email.String()
				fmt.Fprint(conn, "250 ok\r\n")
			case inData:
				email.WriteString(line + "\n")
			case line == "DATA":
				inData = true
				fmt.Fprint(conn, "354 go on\r\n")
			case line == "QUIT":
				fmt.Fprint(conn, "221 bye\r\n")
				return
			default: // EHLO, MAIL FROM, RCPT TO
				fmt.Fprint(conn, "250 ok\r\n")
			}
		}
	}()

	host, port, _ := net.SplitHostPort(listener.Addr().String())
	return Config{SMTPHost: host, SMTPPort: port, From: "masons@example.com"}, received
}

// closedPort returns settings of a mail server that does not answer.
func closedPort(t *testing.T) Config {
	t.Helper()

	listener, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		t.Fatal(err)
	}
	host, port, _ := net.SplitHostPort(listener.Addr().String())
	listener.Close()
	return Config{SMTPHost: host, SMTPPort: port, From: "masons@example.com"}
}

func send(config Config, body string) *httptest.ResponseRecorder {
	response := httptest.NewRecorder()
	request := httptest.NewRequest(http.MethodPost, "/send", strings.NewReader(body))
	newRouter(&Server{config: config}).ServeHTTP(response, request)
	return response
}

const goodEmail = `{"to": "anna@example.com", "subject": "Hello", "html": "<p>Hi</p>", "text": "Hi"}`

func TestSendReturns202WhenSent(t *testing.T) {
	config, received := fakeMailServer(t)

	response := send(config, goodEmail)

	if response.Code != http.StatusAccepted {
		t.Fatalf("status = %d, want 202", response.Code)
	}
	if email := <-received; !strings.Contains(email, "To: anna@example.com") {
		t.Errorf("the mail server got a wrong email:\n%s", email)
	}
}

func TestSendReturns400ForWrongJSON(t *testing.T) {
	response := send(closedPort(t), `{"to": `)

	if response.Code != http.StatusBadRequest {
		t.Errorf("status = %d, want 400", response.Code)
	}
}

func TestSendReturns502WhenMailServerIsDown(t *testing.T) {
	response := send(closedPort(t), goodEmail)

	if response.Code != http.StatusBadGateway {
		t.Errorf("status = %d, want 502", response.Code)
	}
}

func TestHealth(t *testing.T) {
	response := httptest.NewRecorder()
	request := httptest.NewRequest(http.MethodGet, "/health", nil)
	newRouter(&Server{}).ServeHTTP(response, request)

	if response.Code != http.StatusOK || response.Body.String() != "ok" {
		t.Errorf("got %d %q, want 200 ok", response.Code, response.Body.String())
	}
}
