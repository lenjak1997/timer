FROM eclipse-temurin:25-jdk AS build
WORKDIR /src
RUN apt-get update && apt-get install -y --no-install-recommends libatomic1 && rm -rf /var/lib/apt/lists/*
COPY mvnw pom.xml ./
COPY .mvn/ .mvn/
COPY timerclient/ timerclient/
COPY historyclient/ historyclient/
COPY src/ src/
RUN ./mvnw -B package -DskipTests


FROM eclipse-temurin:25-jre
WORKDIR /app
COPY --from=build /src/target/timer-0.0.1-SNAPSHOT.jar timer.jar
RUN mkdir data && chgrp 0 data && chmod g=u data
USER 1001
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "timer.jar"]
