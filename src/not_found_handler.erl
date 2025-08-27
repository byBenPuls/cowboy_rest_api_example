-module(not_found_handler).

-export([init/2]).

-ifdef(TEST).

-export([encode_message/0]).

-endif.

init(Req, Opts) ->
    handle_request(Req, Opts).

handle_request(Req, Opts) ->
    Body = encode_message(),
    Response =
        cowboy_req:reply(404, #{<<"content-type">> => <<"application/json">>}, Body, Req),
    {ok, Response, Opts}.

encode_message() ->
    jsone:encode(#{<<"message">> => <<"not found">>}).
