-module(db).

-export([connect/0, query/1, query/2, get_users/0, create_user/3, get_user/1,
         delete_user/1, update_user/2]).

-ifdef(TEST).

-export([make_set_clauses/2]).

-endif.

-export([start_link/0, stop/0]).
-export([init/1, handle_call/3, handle_cast/2, handle_info/2, terminate/2]).

-behaviour(gen_server).

-record(state, {conn}).

connect() ->
    {ok, DBHost} = application:get_env(app, db_host),
    {ok, DBPort} = application:get_env(app, db_port),
    {ok, DBName} = application:get_env(app, db_name),
    {ok, DBUser} = application:get_env(app, db_user),
    {ok, DBPass} = application:get_env(app, db_password),

    {ok, Conn} =
        epgsql:connect(#{host => DBHost,
                         port => DBPort,
                         username => DBUser,
                         password => DBPass,
                         database => DBName,
                         timeout => 4000,
                         ssl => true,
                         ssl_opts => [{verify, verify_none}]}),
    {ok, Conn}.

query(Sql) ->
    gen_server:call(?MODULE, {query, Sql}).

query(Sql, Params) ->
    gen_server:call(?MODULE, {query, Sql, Params}).

get_users() ->
    {ok, _Columns, Rows} = query("SELECT * FROM users"),
    Rows.

get_user(Id) ->
    {ok, _Columns, Rows} = query("SELECT * FROM users WHERE id = $1 LIMIT (1)", [Id]),
    case Rows of
        [Row] ->
            {ok, Row};
        _ ->
            {error, not_found}
    end.

delete_user(Id) ->
    {ok, 1} = query("DELETE FROM users WHERE id = $1", [Id]),
    ok.

create_user(Name, Email, Comment) ->
    Id = uuid:get_v4(),
    {ok, 1} =
        query("INSERT INTO users (id, name, email, comment) VALUES ($1, $2, "
              "$3, $4)",
              [uuid:uuid_to_string(Id), Name, Email, Comment]),
    Id.

update_user(Id, Updates) ->
    Pairs = maps:to_list(Updates),

    case Pairs of
        [] ->
            {error, empty_update};
        _ ->
            {SetClauses, Values} = make_set_clauses(Pairs, 2),

            Sql = "UPDATE users SET "
                  ++ string:join(SetClauses ++ ["updated_at = now()"], ", ")
                  ++ " WHERE id = $1",

            {ok, 1} = query(Sql, [Id | Values]),
            get_user(Id)
    end.

make_set_clauses([], _) ->
    {[], []};
make_set_clauses([{Field, Value} | Rest], N) ->
    {Clauses, Values} = make_set_clauses(Rest, N + 1),
    {[binary_to_list(Field) ++ " = $" ++ integer_to_list(N) | Clauses], [Value | Values]}.

start_link() ->
    gen_server:start_link({local, ?MODULE}, ?MODULE, [], []).

stop() ->
    gen_server:stop(?MODULE).

init([]) ->
    {ok, Conn} = connect(),

    epgsql:equery(Conn,
                  "CREATE TABLE users (\n        id UUID PRIMARY KEY,\n       "
                  " name VARCHAR(100),\n        email VARCHAR(100) UNIQUE,\n  "
                  "      comment TEXT,\n        created_at TIMESTAMPTZ DEFAULT "
                  "now(),\n        updated_at TIMESTAMPTZ DEFAULT now()\n    )\n"),
    {ok, #state{conn = Conn}}.

handle_call({query, Sql}, _From, State = #state{conn = Conn}) ->
    Result = epgsql:squery(Conn, Sql),
    {reply, Result, State};
handle_call({query, Sql, Params}, _From, State = #state{conn = Conn}) ->
    Result = epgsql:equery(Conn, Sql, Params),
    {reply, Result, State};
handle_call(_Request, _From, State) ->
    {reply, ok, State}.

handle_cast(_Msg, State) ->
    {noreply, State}.

handle_info(_Info, State) ->
    {noreply, State}.

terminate(_Reason, #state{conn = Conn}) ->
    epgsql:close(Conn),
    ok.
