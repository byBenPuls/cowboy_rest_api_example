-module(db_test).

-include_lib("eunit/include/eunit.hrl").

make_set_clauses_empty_test() ->
    {Clauses, Values} = db:make_set_clauses([], 2),
    ?assertEqual([], Clauses),
    ?assertEqual([], Values).

make_set_clauses_one_field_test() ->
    {Clauses, Values} = db:make_set_clauses([{<<"name">>, <<"Alice">>}], 2),
    ?assertEqual(["name = $2"], Clauses),
    ?assertEqual([<<"Alice">>], Values).

make_set_clauses_multiple_fields_test() ->
    {Clauses, Values} =
        db:make_set_clauses([{<<"name">>, <<"Bob">>}, {<<"email">>, <<"bob@x.com">>}], 2),
    ?assertEqual(["name = $2", "email = $3"], Clauses),
    ?assertEqual([<<"Bob">>, <<"bob@x.com">>], Values).

update_user_empty_test() ->
    ?assertEqual({error, empty_update}, db:update_user(<<"id">>, #{})).
