# ---------- Build stage ----------
FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /app

COPY pom.xml .
COPY maven-settings.xml .
COPY src ./src

# Build once with retry/backoff. Maven Central can return HTTP 429 when Render's
# shared build network is rate-limited. maven-settings.xml routes Maven Central
# traffic through Google Cloud's public mirror, avoiding that IP-level throttle.
RUN attempt=1; max_attempts=5; \
    while true; do \
      mvn -B -ntp -s maven-settings.xml -DskipTests package && break; \
      status=$?; \
      if [ "$attempt" -ge "$max_attempts" ]; then \
        echo "Maven build failed after ${max_attempts} attempts (exit ${status})."; \
        exit "$status"; \
      fi; \
      delay=$((attempt * 20)); \
      echo "Maven build attempt ${attempt}/${max_attempts} failed (exit ${status}); retrying in ${delay}s..."; \
      sleep "$delay"; \
      attempt=$((attempt + 1)); \
    done

# ---------- Runtime stage ----------
FROM eclipse-temurin:21-jre
WORKDIR /app

COPY --from=build /app/target/foodflow-backend-1.0.0.jar app.jar

# Spring Boot binds to 0.0.0.0 by default and reads SERVER_PORT / PORT.
ENV PORT=8080
EXPOSE 8080

ENTRYPOINT ["java", "-jar", "/app/app.jar"]
