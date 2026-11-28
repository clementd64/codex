package game

import (
	"context"
	"log/slog"
	"strings"
	"time"

	"connectrpc.com/connect/v2"
	"github.com/clementd64/codex/internal/app"
	"github.com/clementd64/codex/internal/auth"
	gamepb "github.com/clementd64/codex/internal/game/proto"
	"github.com/clementd64/codex/internal/game/proto/gameconnect"
	gamequery "github.com/clementd64/codex/internal/game/query"
	"google.golang.org/protobuf/types/known/emptypb"
)

type GameServer struct {
	app   *app.App
	query *gamequery.Queries
}

func (s *GameServer) Search(
	ctx context.Context,
	req *gamepb.SearchRequest,
) (*gamepb.SearchResponse, error) {
	if strings.TrimSpace(req.GetQuery()) == "" {
		return nil, connect.NewError(connect.CodeInvalidArgument, "query required")
	}

	if req.GetPage() < 1 {
		return nil, connect.NewError(connect.CodeInvalidArgument, "page must be positive")
	}

	if len(strings.TrimSpace(req.GetQuery())) < 3 {
		return nil, connect.NewError(connect.CodeInvalidArgument, "query too short")
	}

	userID, err := auth.SubjectFromContext(ctx)
	if err != nil {
		return nil, err
	}

	games, err := s.query.SearchGame(ctx, gamequery.SearchGameParams{
		UserID: userID,
		Query:  strings.TrimSpace(req.GetQuery()),
		Limit:  24,
		Offset: 24 * (req.GetPage() - 1),
	})
	if err != nil {
		slog.ErrorContext(ctx, "search failed", "error", err)
		return nil, err
	}
	if len(games) == 0 {
		return &gamepb.SearchResponse{
			Page:       1,
			TotalPages: 1,
		}, nil
	}

	res := &gamepb.SearchResponse{
		Page:       req.GetPage(),
		TotalPages: int32(games[0].TotalPages),
		Results:    make([]*gamepb.SearchGame, len(games)),
	}
	for i, game := range games {
		var releaseDate *string
		if game.FirstReleaseDate.Valid {
			date := game.FirstReleaseDate.Time.UTC().Format(time.DateOnly)
			releaseDate = &date
		}

		var cover *string
		if game.CoverImageID != "" {
			c := "https://images.igdb.com/igdb/image/upload/t_cover_big/" +
				game.CoverImageID + ".jpg"
			cover = &c
		}

		res.Results[i] = &gamepb.SearchGame{
			Id:          int32(game.ID),
			Name:        game.Name,
			Cover:       cover,
			Platforms:   game.Platforms,
			ReleaseDate: releaseDate,
			Added:       false,
		}
	}

	return res, nil
}

func (s *GameServer) ListPlatforms(
	ctx context.Context,
	req *emptypb.Empty,
) (*gamepb.ListPlatformsResponse, error) {
	userID, err := auth.SubjectFromContext(ctx)
	if err != nil {
		return nil, err
	}

	platforms, err := s.query.ListPlatform(ctx, userID)
	if err != nil {
		return nil, err
	}

	res := &gamepb.ListPlatformsResponse{
		Platforms: make([]*gamepb.Platform, len(platforms)),
	}
	for i, platform := range platforms {
		res.Platforms[i] = &gamepb.Platform{
			Id:           platform.ID,
			Name:         platform.Name,
			Abbreviation: platform.Abbreviation,
			Added:        platform.Added,
		}
	}

	return res, nil
}

func (s *GameServer) AddPlatform(

	ctx context.Context,
	req *gamepb.AddPlatformRequest,
) (*emptypb.Empty, error) {
	if req.GetPlatformId() <= 0 {
		return nil, connect.NewError(connect.CodeInvalidArgument, "positive platform ID required")
	}

	userID, err := auth.SubjectFromContext(ctx)
	if err != nil {
		return nil, err
	}

	if err := s.query.AddPlatform(ctx, gamequery.AddPlatformParams{UserID: userID, PlatformID: req.GetPlatformId()}); err != nil {
		slog.ErrorContext(ctx, "Adding platform failed", "error", err)
		return nil, connect.NewError(connect.CodeInternal, "could not add platform")
	}

	return &emptypb.Empty{}, nil
}

func (s *GameServer) DeletePlatform(
	ctx context.Context,
	req *gamepb.DeletePlatformRequest,
) (*emptypb.Empty, error) {
	if req.GetPlatformId() <= 0 {
		return nil, connect.NewError(connect.CodeInvalidArgument, "positive platform ID required")
	}

	userID, err := auth.SubjectFromContext(ctx)
	if err != nil {
		return nil, err
	}

	if err := s.query.DeletePlatform(ctx, gamequery.DeletePlatformParams{
		UserID:     userID,
		PlatformID: req.GetPlatformId(),
	}); err != nil {
		slog.ErrorContext(ctx, "Delete platform failed", "error", err)
		return nil, connect.NewError(connect.CodeInternal, "could not delete platform")
	}

	return &emptypb.Empty{}, nil
}

func Register(server *connect.Server, application *app.App) *GameServer {
	s := &GameServer{
		app:   application,
		query: gamequery.New(application.DB),
	}
	gameconnect.RegisterGameServiceHandler(server, s)
	return s
}
