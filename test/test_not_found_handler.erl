-module(test_not_found_handler).

-include_lib("eunit/include/eunit.hrl").

encode_message_test() ->
    Json = not_found_handler:encode_message(),
    Decoded = jsone:decode(Json),
    ?assertEqual(#{<<"message">> => <<"not found">>}, Decoded).
