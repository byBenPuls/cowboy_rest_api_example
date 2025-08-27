-module(app).

-behaviour(application).

-export([start/2, stop/1]).

start(_StartType, _StartArgs) ->
    Dispatch =
        cowboy_router:compile([{'_',
                                [{"/api/v1/users", users_handler, []},
                                 {"/api/v1/users/:id", users_handler, []},
                                 {"/api/[...]", not_found_handler, []},
                                 {"/", cowboy_static, {priv_file, app, "static/index.html"}},
                                 {"/index.html",
                                  cowboy_static,
                                  {priv_file, app, "static/index.html"}},
                                 {"/assets/[...]", cowboy_static, {priv_dir, app, "static/assets"}},
                                 {"/[...]", cowboy_static, {priv_file, app, "static/404.html"}}]}]),

    {ok, _} =
        cowboy:start_clear(http_listener, [{port, 8080}], #{env => #{dispatch => Dispatch}}),

    app_sup:start_link().

stop(_State) ->
    db:stop(),

    ok.
