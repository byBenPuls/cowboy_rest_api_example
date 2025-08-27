FROM erlang:27-alpine

WORKDIR /app

RUN apk add --no-cache git make

COPY rebar.config .
RUN rebar3 compile

COPY src ./src

COPY config ./config

RUN rebar3 compile

EXPOSE 8080 8443

CMD ["erl", "-config config/sys.config", "-eval", "application:ensure_all_started(app)."]
