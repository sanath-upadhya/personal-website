# The contact form's sender. Built on the server by `docker compose up -d --build` (README.md).

FROM maven:3.9.11-eclipse-temurin-21 AS build
WORKDIR /src
COPY pom.xml .
COPY src src
# The tests run here too, so a broken build never starts.
RUN mvn -q -B package

FROM eclipse-temurin:21-jre-alpine
RUN adduser -D -H -u 10001 sender
COPY --from=build /src/target/contact-sender.jar /app/contact-sender.jar
USER 10001
# A small, fixed heap: the whole container stays well under its 128 MB limit.
ENV JAVA_TOOL_OPTIONS="-Xmx48m -Xss512k -XX:MaxMetaspaceSize=48m -XX:+UseSerialGC -XX:TieredStopAtLevel=1 -XX:-UsePerfData"
EXPOSE 3300
HEALTHCHECK --interval=30s --timeout=3s --retries=3 CMD wget -qO- http://127.0.0.1:3300/healthz > /dev/null || exit 1
ENTRYPOINT ["java", "-jar", "/app/contact-sender.jar"]
