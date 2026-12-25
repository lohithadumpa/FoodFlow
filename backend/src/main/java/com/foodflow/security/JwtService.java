package com.foodflow.security;

import com.foodflow.entity.User;
import com.foodflow.enums.Role;
import com.foodflow.exception.UnauthorizedException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.Base64;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Minimal HS256 JWT implementation using only JDK crypto primitives.
 * Token payload: {"sub":"<userId>","email":"...","role":"...","iat":...,"exp":...}
 */
@Service
public class JwtService {

    private static final Base64.Encoder URL_ENCODER = Base64.getUrlEncoder().withoutPadding();
    private static final Base64.Decoder URL_DECODER = Base64.getUrlDecoder();
    private static final String HEADER_JSON = "{\"alg\":\"HS256\",\"typ\":\"JWT\"}";

    private static final Pattern SUB_PATTERN = Pattern.compile("\"sub\"\\s*:\\s*\"([^\"]+)\"");
    private static final Pattern EMAIL_PATTERN = Pattern.compile("\"email\"\\s*:\\s*\"([^\"]+)\"");
    private static final Pattern ROLE_PATTERN = Pattern.compile("\"role\"\\s*:\\s*\"([^\"]+)\"");
    private static final Pattern EXP_PATTERN = Pattern.compile("\"exp\"\\s*:\\s*(\\d+)");

    private final byte[] secretBytes;
    private final long expirationMs;

    public JwtService(
            @Value("${app.jwt.secret}") String secret,
            @Value("${app.jwt.expiration-ms}") long expirationMs) {
        if (secret == null || secret.getBytes(StandardCharsets.UTF_8).length < 32) {
            throw new IllegalStateException("app.jwt.secret must be at least 32 bytes long");
        }
        this.secretBytes = secret.getBytes(StandardCharsets.UTF_8);
        this.expirationMs = expirationMs;
    }

    public record JwtPayload(Long userId, String email, Role role, long expiresAtEpochSeconds) {}

    public String generateToken(User user) {
        long now = Instant.now().getEpochSecond();
        long exp = Instant.now().plusMillis(expirationMs).getEpochSecond();

        String payload = "{\"sub\":\"" + user.getId()
                + "\",\"email\":\"" + escape(user.getEmail())
                + "\",\"role\":\"" + user.getRole().name()
                + "\",\"iat\":" + now
                + ",\"exp\":" + exp + "}";

        String headerPart = encode(HEADER_JSON);
        String payloadPart = encode(payload);
        String signature = sign(headerPart + "." + payloadPart);
        return headerPart + "." + payloadPart + "." + signature;
    }

    public JwtPayload parseToken(String token) {
        if (token == null || token.isBlank()) {
            throw new UnauthorizedException("Missing authentication token");
        }
        String[] parts = token.split("\\.");
        if (parts.length != 3) {
            throw new UnauthorizedException("Invalid authentication token");
        }

        String expectedSignature = sign(parts[0] + "." + parts[1]);
        if (!MessageDigest.isEqual(
                expectedSignature.getBytes(StandardCharsets.UTF_8),
                parts[2].getBytes(StandardCharsets.UTF_8))) {
            throw new UnauthorizedException("Invalid authentication token signature");
        }

        String payloadJson;
        try {
            payloadJson = new String(URL_DECODER.decode(parts[1]), StandardCharsets.UTF_8);
        } catch (IllegalArgumentException e) {
            throw new UnauthorizedException("Invalid authentication token encoding");
        }

        try {
            Long userId = Long.valueOf(required(SUB_PATTERN, payloadJson, "subject"));
            String email = required(EMAIL_PATTERN, payloadJson, "email");
            Role role = Role.valueOf(required(ROLE_PATTERN, payloadJson, "role"));
            long exp = Long.parseLong(required(EXP_PATTERN, payloadJson, "exp"));

            if (Instant.now().getEpochSecond() >= exp) {
                throw new UnauthorizedException("Session expired. Please log in again.");
            }
            return new JwtPayload(userId, email, role, exp);
        } catch (UnauthorizedException e) {
            throw e;
        } catch (Exception e) {
            throw new UnauthorizedException("Invalid authentication token");
        }
    }

    private String required(Pattern pattern, String json, String field) {
        Matcher matcher = pattern.matcher(json);
        if (!matcher.find()) {
            throw new UnauthorizedException("Invalid authentication token (" + field + ")");
        }
        return matcher.group(1);
    }

    private String encode(String value) {
        return URL_ENCODER.encodeToString(value.getBytes(StandardCharsets.UTF_8));
    }

    private String sign(String data) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secretBytes, "HmacSHA256"));
            return URL_ENCODER.encodeToString(mac.doFinal(data.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception e) {
            throw new IllegalStateException("Unable to sign token", e);
        }
    }

    private String escape(String value) {
        return value.replace("\\", "\\\\").replace("\"", "\\\"");
    }
}