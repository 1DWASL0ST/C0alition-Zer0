FROM gradle:8.14.4-jdk21 AS build
WORKDIR /app

COPY settings.gradle.kts build.gradle.kts ./
COPY gradle ./gradle
COPY server ./server

RUN rm -f /app/gradle/gradle-daemon-jvm.properties \
          /app/server/gradle/gradle-daemon-jvm.properties

WORKDIR /app/server
RUN java -version && gradle buildFatJar --no-daemon

FROM eclipse-temurin:21-jre-alpine
WORKDIR /app

COPY --from=build /app/server/build/libs/*.jar app.jar
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]