package WebUI

import (
	"strings"
	"testing"
)

// WNC: Tests for the reversible DNN key encoding. These MUST match the UDR
// implementation (NFs/udr/internal/util/convert.go) byte-for-byte, because UDR
// reads the same MongoDB documents the webconsole writes.
func TestWNCEscapeDnnEncoding(t *testing.T) {
	cases := []struct {
		dnn     string
		encoded string
	}{
		{"internet", "internet"},
		{"ims", "ims"},
		{"fast.t-mobile.com", "fast_2Et-mobile_2Ecom"},
		{"v2x_ip", "v2x_5Fip"},
		{"a.b", "a_2Eb"},
		{"a_2Eb", "a_5F2Eb"},         // WNC: literal underscore must NOT collide with "a.b"
		{"a._5F_b", "a_2E_5F5F_5Fb"}, // WNC: DNN literally containing the escape code
		{"", ""},
	}
	for _, c := range cases {
		if got := EscapeDnn(c.dnn); got != c.encoded {
			t.Errorf("EscapeDnn(%q) = %q, want %q", c.dnn, got, c.encoded)
		}
		if strings.Contains(EscapeDnn(c.dnn), ".") {
			t.Errorf("EscapeDnn(%q) = %q contains '.', invalid as a Mongo field name", c.dnn, EscapeDnn(c.dnn))
		}
	}
}

// WNC: any valid DNN must round-trip exactly through escape+unescape.
func TestWNCEscapeDnnRoundTrip(t *testing.T) {
	dnns := []string{
		"internet", "ims", "fast.t-mobile.com", "v2x_ip",
		"a_b.c_d", "a._5F_b", "a_2Eb", "a.b", "",
		"V5GA01INTERNET", "sos",
	}
	for _, d := range dnns {
		if got := UnescapeDnn(EscapeDnn(d)); got != d {
			t.Errorf("round-trip failed: UnescapeDnn(EscapeDnn(%q)) = %q", d, got)
		}
	}
}
