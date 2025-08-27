-module(test_users_handler).

-include_lib("eunit/include/eunit.hrl").

format_user_test() ->
    User =
        {1, <<"Alice">>, <<"alice@example.com">>, <<"hi">>, <<"2025-01-01">>, <<"2025-02-01">>},
    Map = users_handler:format_user(User),
    ?assertEqual(1, maps:get(<<"id">>, Map)),
    ?assertEqual(<<"Alice">>, maps:get(<<"name">>, Map)).

allowed_methods_test() ->
    {Methods, _, _} = users_handler:allowed_methods(dummy_req, dummy_state),
    ?assert(lists:member(<<"GET">>, Methods)),

    ?assert(lists:member(<<"PATCH">>, Methods)).

content_types_provided_test() ->
    {Provided, _, _} = users_handler:content_types_provided(dummy_req, dummy_state),
    ?assertEqual([{<<"application/json">>, get_resource}], Provided).

content_types_accepted_test() ->
    {Accepted, _, _} = users_handler:content_types_accepted(dummy_req, dummy_state),
    ?assertEqual([{<<"application/json">>, accept_json}], Accepted).
