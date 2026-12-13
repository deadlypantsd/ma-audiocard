class MusicAssistantAudioControl extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._hass = null;
    this._config = null;
    this._providers = [];
    this._providersLoaded = false;
    this._providersLoading = false;
    this._selectedProviderIndex = 0;
    this._selectedCategory = "tracks";
    this._selectedUri = null;
    this._tracks = [];
    this._tracksLoaded = false;
    this._tracksLoading = false;
    this._tracksError = null;
    this._artists = [];
    this._artistsLoaded = false;
    this._artistsLoading = false;
    this._artistsError = null;
    this._albums = [];
    this._albumsLoaded = false;
    this._albumsLoading = false;
    this._albumsError = null;
    this._playlists = [];
    this._playlistsLoaded = false;
    this._playlistsLoading = false;
    this._playlistsError = null;
    this._renderedCategory = null;
    this._rendered = false;
    this._artworkUrlCache = new Map();
    this._speakerStates = new Map();
    this._speakerRefreshPending = false;
    this._speakerRefreshAt = 0;
  }
  /***************************************************************************
   * CONFIG
   ***************************************************************************/
  setConfig(config) {
    if (!config.player) {
      throw new Error("ma-audiocard-control requires a player");
    }
    this._config = {
      provider: "tidal",
      provider_name: "TIDAL",
      ...config,
    };
  }
  set hass(hass) {
    this._hass = hass;
    if (!this._rendered) {
      this._render();
      this._rendered = true;
    }
    this._update();
  }
  getCardSize() {
    return 1;
  }
  /***************************************************************************
   * ICONS
   ***************************************************************************/
  _speakerSvg() {
    return `
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <rect
          x="6"
          y="2.5"
          width="12"
          height="19"
          rx="1.5"
          fill="none"
          stroke="currentColor"
          stroke-width="1.7"
        ></rect>
        <circle
          cx="12"
          cy="7.5"
          r="1.5"
          fill="currentColor"
          stroke="none"
        ></circle>
        <circle
          cx="12"
          cy="15.5"
          r="3.2"
          fill="none"
          stroke="currentColor"
          stroke-width="1.7"
        ></circle>
      </svg>
    `;
  }
  _globeSvg() {
    return `
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle
          cx="12"
          cy="12"
          r="9"
          fill="none"
          stroke="currentColor"
          stroke-width="1.7"
        ></circle>
        <path
          d="M3 12 H21"
          fill="none"
          stroke="currentColor"
          stroke-width="1.7"
          stroke-linecap="round"
        ></path>
        <path
          d="M12 3 C8.6 6.4 8.6 17.6 12 21"
          fill="none"
          stroke="currentColor"
          stroke-width="1.7"
          stroke-linecap="round"
        ></path>
        <path
          d="M12 3 C15.4 6.4 15.4 17.6 12 21"
          fill="none"
          stroke="currentColor"
          stroke-width="1.7"
          stroke-linecap="round"
        ></path>
      </svg>
    `;
  }
  /***************************************************************************
   * INITIAL RENDER
   ***************************************************************************/
  _render() {
    this.shadowRoot.innerHTML = `
            <style>
        :host {
          display: block;
          width: 100%;
          height: 100%;
          box-sizing: border-box;
        }
        * {
          box-sizing: border-box;
        }
        button {
          font-family: inherit;
        }
        /*********************************************************************
         * ROOT
         *********************************************************************/
        .audio-root {
          position: relative;
          display: grid;
          grid-template-columns:
            35% minmax(0, 1fr);
          grid-template-areas:
            "left right";
          gap: 1vw;
          width: 100%;
          height: calc(100vh - 132px);
          height: calc(100dvh - 132px);
          height: min(calc(100dvh - 92px), calc(var(--popup-max-height, 100dvh) - 92px));
          min-width: 0;
          min-height: 0;
        }
        /*********************************************************************
         * LEFT PANE
         *********************************************************************/
        .left-pane {
          grid-area: left;
          position: relative;
          width: 100%;
          height: 100%;
          min-width: 0;
          min-height: 0;
          padding-right: 1vw;
        }
        /*********************************************************************
         * PROVIDER
         *********************************************************************/
        .provider {
          display: grid;
          grid-template-columns:
            3.2vw minmax(0, 1fr) 3.2vw;
          grid-template-areas:
            "previous provider next";
          align-items: center;
          width: 100%;
          height: 5.6vw;
        }
        .provider-prev {
          grid-area: previous;
        }
        .provider-next {
          grid-area: next;
        }
        .provider-button {
          position: relative;
          width: 100%;
          height: 100%;
          padding: 0;
          background: none;
          border: none;
          cursor: pointer;
          opacity: 0.72;
        }
        .provider-button::before {
          content: "";
          position: absolute;
          top: 50%;
          left: 50%;
          width: 0.95vw;
          height: 0.95vw;
          border-top:
            0.20vw solid rgba(255,255,255,0.92);
          border-right:
            0.20vw solid rgba(255,255,255,0.92);
        }
        .provider-prev::before {
          transform:
            translate(-35%, -50%)
            rotate(-135deg);
        }
        .provider-next::before {
          transform:
            translate(-65%, -50%)
            rotate(45deg);
        }
        .provider-current {
          grid-area: provider;
          display: flex;
          align-items: center;
          justify-content: center;
          min-width: 0;
          height: 100%;
        }
        .provider-name {
          display: block;
          font-size: 2.4vw;
          font-weight: 600;
          line-height: 1;
          letter-spacing: 0.20em;
          color:
            rgba(255,255,255,0.92);
          white-space: nowrap;
        }
        /*********************************************************************
         * SPEAKER HEADING
         *********************************************************************/
        .speaker-heading {
          margin-top: 0.3vw;
          margin-bottom: 0.45vw;
          font-size: 1.65vw;
          font-weight: 500;
          color:
            rgba(255,255,255,0.65);
        }
        /*********************************************************************
         * SPEAKER LIST
         *********************************************************************/
        .speaker-list {
          position: absolute;
          top: 7.6vw;
          left: 0;
          right: 1vw;
          bottom: 7vw;
          overflow-y: auto;
          overflow-x: hidden;
          min-height: 0;
          scrollbar-width: thin;
          overscroll-behavior-y: contain;
        }
        /*********************************************************************
         * SPEAKER ROW
         *********************************************************************/
        .speaker-row {
          display: grid;
          grid-template-columns:
            4.2vw minmax(0, 1fr) auto;
          grid-template-areas:
            "icon text control";
          align-items: center;
          min-height: 6.2vw;
          padding:
            0.3vw
            0.75vw
            0.3vw
            0;
        }
        .speaker-row-icon {
          grid-area: icon;
          display: flex;
          align-items: center;
          justify-content: center;
          width: 4.2vw;
          height: 100%;
          color:
            rgba(255,255,255,0.72);
        }
        .speaker-row-icon svg {
          display: block;
          width: 2.5vw;
          height: 2.5vw;
          overflow: visible;
        }
        .speaker-row-text {
          grid-area: text;
          min-width: 0;
        }
        .speaker-row-name {
          overflow: hidden;
          font-size: 2vw;
          font-weight: 500;
          line-height: 1.2;
          color:
            rgba(255,255,255,0.92);
          white-space: nowrap;
          text-overflow: ellipsis;
        }
        .speaker-row-secondary {
          margin-top: 0.18vw;
          font-size: 1.65vw;
          font-weight: 400;
          line-height: 1.15;
          color:
            rgba(255,255,255,0.58);
        }
        .speaker-row-control {
          grid-area: control;
          display: flex;
          align-items: center;
          justify-content: flex-end;
          min-width: 4vw;
        }
        .speaker-row-control ha-switch {
          transform: scale(0.90);
          transform-origin: right center;
        }
        .speaker-placeholder {
          padding: 0.9vw 0;
          font-size: 1.5vw;
          color:
            rgba(255,255,255,0.45);
        }
        /*********************************************************************
         * EVERYWHERE
         *********************************************************************/
        .everywhere-row {
          position: absolute;
          left: 0.8vw;
          bottom: 0.8vw;
          display: grid;
          grid-template-columns:
            4.2vw minmax(0, 1fr) auto;
          grid-template-areas:
            "icon text control";
          align-items: center;
          width:
            calc(100% - 2.4vw);
          min-height: 5.5vw;
        }
        .everywhere-icon {
          grid-area: icon;
          display: flex;
          align-items: center;
          justify-content: center;
          width: 4.2vw;
          height: 100%;
          color:
            rgba(255,255,255,0.72);
        }
        .everywhere-icon svg {
          display: block;
          width: 2.6vw;
          height: 2.6vw;
          overflow: visible;
        }
        .everywhere-name {
          grid-area: text;
          font-size: 2vw;
          font-weight: 500;
          color:
            rgba(255,255,255,0.92);
        }
        .everywhere-control {
          grid-area: control;
          display: flex;
          align-items: center;
          justify-content: flex-end;
          min-width: 4vw;
        }
        .everywhere-control ha-switch {
          transform: scale(0.90);
          transform-origin: right center;
        }
        /*********************************************************************
         * RIGHT PANE
         *********************************************************************/
        .right-pane {
          grid-area: right;
          position: relative;
          width: 100%;
          height: 100%;
          min-width: 0;
          min-height: 0;
        }
        /*********************************************************************
         * CATEGORY BAR
         *********************************************************************/
        .category-bar {
          display: flex;
          width: 100%;
          overflow: hidden;
          border:
            1px solid rgba(255,255,255,0.10);
          border-radius:
            0.55vw;
          background:
            rgba(255,255,255,0.015);
        }
        .category-button {
          flex: 1 1 0;
          min-width: 0;
          height: 5vw;
          padding: 0;
          border: none;
          border-radius: 0;
          background: none;
          font-size: 1.75vw;
          font-weight: 500;
          color:
            rgba(255,255,255,0.72);
          cursor: pointer;
        }
        .category-button:disabled {
          display: none;
        }
        .category-button.selected {
          background:
            rgba(255,255,255,0.06);
          font-weight: 600;
          color:
            rgba(255,255,255,0.92);
        }
        /*********************************************************************
         * MEDIA LIST
         *********************************************************************/
        .media-list {
          position: absolute;
          top: 5.75vw;
          left: 0;
          right: 0;
          bottom: 7vw;
          overflow-y: auto;
          overflow-x: hidden;
          border-radius: 0;
          scrollbar-width: thin;
          overscroll-behavior-y: contain;
        }
        .media-placeholder {
          padding: 1vw;
          font-size: 1.5vw;
          color:
            rgba(255,255,255,0.45);
        }
        /*********************************************************************
         * MEDIA ROW
         *********************************************************************/
        .media-row {
          display: grid;
          grid-template-areas:
            "art title"
            "art meta";
          grid-template-columns:
            6.5vw minmax(0, 1fr);
          grid-template-rows:
            auto auto;
          column-gap: 0.75vw;
          align-content: center;
          height: 6.4vw;
          padding:
            0.55vw 0.9vw;
          margin-bottom:
            0.55vw;
          border:
            1px solid transparent;
          border-radius:
            0.55vw;
          background:
            transparent;
          cursor: pointer;
          user-select: none;
        }
        .media-row.selected {
          border-color:
            rgba(255,255,255,0.22);
          background:
            rgba(255,255,255,0.035);
        }
        .media-art-cell {
          grid-area: art;
          display: flex;
          align-items: center;
          justify-content: flex-start;
          width: 6.4vw;
          height: 6.4vw;
        }
        .media-art {
          display: block;
          width: 6.4vw;
          height: 6.4vw;
          border-radius:
            0.4vw;
          object-fit: cover;
          background:
            rgba(255,255,255,0.04);
        }
        .media-art-placeholder {
          width: 6.4vw;
          height: 6.4vw;
          border-radius:
            0.4vw;
          background:
            rgba(255,255,255,0.04);
        }
        .media-title {
          grid-area: title;
          align-self: end;
          min-width: 0;
          overflow: hidden;
          font-size: 2vw;
          font-weight: 600;
          line-height: 1.15;
          color:
            rgba(255,255,255,0.95);
          white-space: nowrap;
          text-overflow: ellipsis;
        }
        .media-meta {
          grid-area: meta;
          align-self: start;
          min-width: 0;
          margin-top:
            0.2vw;
          overflow: hidden;
          font-size: 1.55vw;
          font-weight: 400;
          line-height: 1.2;
          color:
            rgba(255,255,255,0.58);
          white-space: nowrap;
          text-overflow: ellipsis;
        }
        /*********************************************************************
         * PLAY
         *********************************************************************/
        .dstm-button {
          position: absolute;
          right: 14.6vw;
          bottom: 0.8vw;
          display: flex;
          align-items: center;
          justify-content: center;
          width: 10.5vw;
          height: 5.5vw;
          padding: 0;
          border:
            1px solid rgba(255,255,255,0.10);
          border-radius:
            0.55vw;
          background:
            rgba(255,255,255,0.04);
          color:
            rgba(255,255,255,0.92);
          cursor: pointer;
        }
        .dstm-label {
          font-size: 1.6vw;
          font-weight: 600;
          line-height: 1;
          letter-spacing: 0.08em;
        }
        .dstm-button.disabled {
          opacity: 0.35;
          pointer-events: none;
        }
        .play-button {
          position: absolute;
          right: 0.8vw;
          bottom: 0.8vw;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 0.8vw;
          width: 13vw;
          height: 5.5vw;
          padding: 0;
          border:
            1px solid rgba(255,255,255,0.10);
          border-radius:
            0.55vw;
          background:
            rgba(255,255,255,0.04);
          color:
            rgba(255,255,255,0.92);
          cursor: pointer;
        }
        .play-triangle {
          width: 0;
          height: 0;
          border-top:
            0.65vw solid transparent;
          border-bottom:
            0.65vw solid transparent;
          border-left:
            0.95vw solid rgba(255,255,255,0.92);
        }
        .play-label {
          font-size: 1.6vw;
          font-weight: 600;
          line-height: 1;
          letter-spacing: 0.08em;
        }
        .play-button.disabled {
          opacity: 0.35;
          pointer-events: none;
        }
      </style>
      <div class="audio-root">
        <section class="left-pane">
          <div class="provider">
            <button
              class="provider-button provider-prev"
              type="button"
            ></button>
            <div class="provider-current">
              <span class="provider-name">
                TIDAL
              </span>
            </div>
            <button
              class="provider-button provider-next"
              type="button"
            ></button>
          </div>
          <div class="speaker-heading">
            Speakers
          </div>
          <div class="speaker-list">
            <div class="speaker-placeholder">
              Loading speakers...
            </div>
          </div>
          <div class="everywhere-row">
            <div class="everywhere-icon">
              ${this._globeSvg()}
            </div>
            <div class="everywhere-name">
              Everywhere
            </div>
            <div class="everywhere-control">
              <ha-switch></ha-switch>
            </div>
          </div>
        </section>
        <section class="right-pane">
          <div class="category-bar">
            <button
              class="category-button selected"
              data-category="tracks"
              type="button"
            >
              Tracks
            </button>
            <button
              class="category-button"
              data-category="artists"
              type="button"
            >
              Artists
            </button>
            <button
              class="category-button"
              data-category="albums"
              type="button"
            >
              Albums
            </button>
            <button
              class="category-button"
              data-category="playlists"
              type="button"
            >
              Playlists
            </button>
          </div>
          <div class="media-list">
            <div class="media-placeholder">
              Loading Tracks...
            </div>
          </div>
          <button
            class="dstm-button disabled"
            type="button"
          >
            <span class="dstm-label">
              DSTM
            </span>
          </button>
          <button
            class="play-button disabled"
            type="button"
          >
            <span class="play-triangle"></span>
            <span class="play-label">
              PLAY
            </span>
          </button>
        </section>
      </div>
    `;
    this._wireStaticEvents();
  }
  /***************************************************************************
   * STATIC EVENTS
   ***************************************************************************/
  _wireStaticEvents() {
    this.shadowRoot
      .querySelector(".provider-prev")
      ?.addEventListener("click", () => this._previousProvider());
    this.shadowRoot
      .querySelector(".provider-next")
      ?.addEventListener("click", () => this._nextProvider());
    this.shadowRoot.querySelectorAll(".category-button").forEach((button) => {
      button.addEventListener("click", () => {
        const nextCategory = button.dataset.category;
        if (nextCategory === this._selectedCategory) {
          return;
        }
        this._selectedCategory = nextCategory;
        this._selectedUri = null;
        this._saveMediaState();
        this._updateCategories();
        this._updatePlayButton();
        this._updateMedia(true);
      });
    });
    this.shadowRoot
      .querySelector(".play-button")
      .addEventListener("click", () => this._playSelected());
    this.shadowRoot
      .querySelector(".everywhere-control ha-switch")
      .addEventListener("change", (event) => {
        this._toggleEverywhere(event.currentTarget.checked);
      });
    this.shadowRoot
      .querySelector(".dstm-button")
      .addEventListener("click", () => this._playSelectedWithDstm());
  }
  /***************************************************************************
   * UPDATE
   ***************************************************************************/
  _update() {
    if (!this._hass || !this._config) {
      return;
    }
    this._loadProviders();
    this._updateProviderDisplay();
    this._updateCategories();
    this._refreshSpeakerStates();
    this._updateSpeakers();
    this._updatePlayButton();
    this._updateMedia();
  }
  /***************************************************************************
   * CATEGORY STATE
   ***************************************************************************/
  _updateCategories() {
    const provider = this._getSelectedProvider();
    const isSiriusXm = provider?.domain === "siriusxm";
    this.shadowRoot.querySelectorAll(".category-button").forEach((button) => {
      const category = button.dataset.category;
      /*
       * Provider-specific labels / availability
       */
      if (isSiriusXm) {
        if (category === "tracks") {
          button.textContent = "Stations";
          button.disabled = false;
        } else if (category === "playlists") {
          button.textContent = "Xtras";
          button.disabled = false;
        } else {
          button.textContent = "";
          button.disabled = true;
        }
      } else {
        const labels = {
          tracks: "Tracks",
          artists: "Artists",
          albums: "Albums",
          playlists: "Playlists",
        };
        button.textContent = labels[category] || "";
        button.disabled = false;
      }
      /*
       * Selected state
       */
      button.classList.toggle(
        "selected",
        !button.disabled && category === this._selectedCategory
      );
    });
  }
  /***************************************************************************
   * MUSIC ASSISTANT PLAYERS
   ***************************************************************************/
  connectedCallback() {
    this._speakerRefreshAt = 0;
    this._refreshSpeakerStates();
    this._speakerRefreshTimer = setInterval(() => this._refreshSpeakerStates(), 15000);
  }
  disconnectedCallback() {
    clearInterval(this._speakerRefreshTimer);
  }
  async _refreshSpeakerStates() {
    if (!this.isConnected || !this._hass || this._speakerRefreshPending ||
        Date.now() - this._speakerRefreshAt < 15000) return;
    this._speakerRefreshPending = true;
    this._speakerRefreshAt = Date.now();
    try {
      const states = await this._hass.connection.sendMessagePromise({ type: "get_states" });
      if (!Array.isArray(states)) return;
      this._speakerStates = new Map(states.filter(state =>
        state.entity_id.startsWith("media_player.")
      ).map(state => [state.entity_id, state]));
      if (this.isConnected) this._updateSpeakers();
    } catch (error) {
      console.warn("[ma-audiocard] Unable to refresh speaker states:", error);
    } finally {
      this._speakerRefreshPending = false;
    }
  }
  _getMusicAssistantPlayers() {
    if (!this._hass) {
      return [];
    }
    const states = new Map(this._speakerStates);
    for (const [id, state] of Object.entries(this._hass.states)) {
      if (!id.startsWith("media_player.")) continue;
      const previous = states.get(id);
      if (!previous || (state.last_updated || "") >= (previous.last_updated || "")) {
        states.set(id, state);
      }
    }
    return Array.from(states.entries())
      .filter(([entityId, stateObj]) => {
        if (!entityId.startsWith("media_player.")) {
          return false;
        }
        const attrs = stateObj.attributes || {};
        return (
          attrs.app_id === "music_assistant" &&
          attrs.mass_player_type === "player" &&
          stateObj.state !== "unavailable"
        );
      })
      .map(([entityId, stateObj]) => ({
        entityId,
        stateObj,
      }))
      .sort((a, b) => {
        const localId = this._config.player;
        /*
         * THIS SPEAKER ALWAYS FIRST.
         */
        if (a.entityId === localId) {
          return -1;
        }
        if (b.entityId === localId) {
          return 1;
        }
        const nameA = (
          a.stateObj.attributes.friendly_name || a.entityId
        ).toLowerCase();
        const nameB = (
          b.stateObj.attributes.friendly_name || b.entityId
        ).toLowerCase();
        return nameA.localeCompare(nameB);
      });
  }
  /***************************************************************************
   * GROUP MEMBERS
   ***************************************************************************/
  _getGroupMembers(stateObj) {
    const raw = stateObj?.attributes?.group_members;
    if (!raw) {
      return [];
    }
    if (Array.isArray(raw)) {
      return raw;
    }
    if (typeof raw === "string") {
      return raw
        .split(",")
        .map((value) => value.trim())
        .filter(Boolean);
    }
    return [];
  }
  /***************************************************************************
   * CURRENT GROUP
   ***************************************************************************/
  _getCurrentGroup(players) {
    const localId = this._config.player;
    const local = players.find((player) => player.entityId === localId);
    if (!local) {
      return {
        local: null,
        leader: null,
        leaderId: localId,
        members: new Set([localId]),
      };
    }
    /*
     * If local appears in another player's group_members,
     * local has been pulled into that player's group.
     */
    const parent = players.find((player) => {
      if (player.entityId === localId) {
        return false;
      }
      const members = this._getGroupMembers(player.stateObj);
      return (
        members.length > 1 &&
        /*
         * A real group leader should be the
         * first member of its own group.
         */
        members[0] === player.entityId &&
        members.includes(localId)
      );
    });
    const leader = parent || local;
    let members = this._getGroupMembers(leader.stateObj);
    if (members.length === 0) {
      members = [leader.entityId];
    }
    if (!members.includes(leader.entityId)) {
      members.unshift(leader.entityId);
    }
    return {
      local,
      leader,
      leaderId: leader.entityId,
      members: new Set(members),
    };
  }
  /***************************************************************************
   * SPEAKER RENDER
   ***************************************************************************/
  _updateSpeakers() {
    const list = this.shadowRoot.querySelector(".speaker-list");
    if (!list) {
      return;
    }
    const players = this._getMusicAssistantPlayers();
    if (players.length === 0) {
      this._speakerSignature = null;
      list.innerHTML = `
        <div class="speaker-placeholder">
          No Music Assistant speakers found
        </div>
      `;
      return;
    }
    const group = this._getCurrentGroup(players);
    const localId = this._config.player;
    const localIsChild = group.leaderId !== localId;
    const signature = JSON.stringify([
      localId, group.leaderId,
      players.map(({ entityId, stateObj }) => [
        entityId, stateObj.attributes?.friendly_name || entityId,
      ]),
    ]);
    if (this._speakerSignature !== signature ||
        this._speakerList !== list) {
      this._speakerSignature = signature;
      this._speakerList = list;
      this._speakerControls = new Map();
      list.innerHTML = "";
      for (const player of players) {
        const entityId = player.entityId;
        const isLocal = entityId === localId;
        const row = document.createElement("div");
        row.className = "speaker-row";
        const icon = document.createElement("div");
        icon.className = "speaker-row-icon";
        icon.innerHTML = this._speakerSvg();
        const text = document.createElement("div");
        text.className = "speaker-row-text";
        const name = document.createElement("div");
        name.className = "speaker-row-name";
        name.textContent = player.stateObj.attributes?.friendly_name || entityId;
        text.appendChild(name);
        if (isLocal) {
          const secondary = document.createElement("div");
          secondary.className = "speaker-row-secondary";
          secondary.textContent = "(This Speaker)";
          text.appendChild(secondary);
        }
        const control = document.createElement("div");
        control.className = "speaker-row-control";
        row.append(icon, text, control);
        list.appendChild(row);
        if (!isLocal || localIsChild) {
          this._speakerControls.set(entityId, { control, toggle: null });
        }
      }
    }
    if (!customElements.get("ha-switch")) {
      if (!this._speakerSwitchPending) {
        this._speakerSwitchPending = true;
        customElements.whenDefined("ha-switch").then(() => {
          this._speakerSwitchPending = false;
          this._updateSpeakers();
        });
      }
      return;
    }
    for (const [entityId, entry] of this._speakerControls) {
      try {
        if (!entry.toggle) {
          const toggle = document.createElement("ha-switch");
          entry.control.appendChild(toggle);
          entry.toggle = toggle;
          toggle.addEventListener("change", (event) => {
            const checked = event.currentTarget.checked;
            const current = this._getCurrentGroup(this._getMusicAssistantPlayers());
            const localIsChild = current.leaderId !== this._config.player;
            if (localIsChild && entityId === this._config.player) {
              if (!checked) this._leaveCurrentGroup(entityId);
              return;
            }
            if (localIsChild && entityId === current.leaderId && !checked) {
              this._leaveCurrentGroup(this._config.player);
              return;
            }
            this._toggleSpeaker(entityId, checked, current.leaderId);
          });
        }
        const checked = entityId === localId ? localIsChild : group.members.has(entityId);
        if (entry.toggle.checked !== checked) entry.toggle.checked = checked;
      } catch (error) {
        console.error("[ma-audiocard] Speaker switch update failed:", entityId, error);
      }
    }
    this._updateEverywhere(players, group);
  }
  /***************************************************************************
   * LOCAL SPEAKER LEAVES CURRENT GROUP
   ***************************************************************************/
  async _leaveCurrentGroup(entityId) {
    if (!this._hass) {
      return;
    }
    try {
      await this._hass.callService(
        "media_player",
        "unjoin",
        {},
        {
          entity_id: entityId,
        }
      );
    } catch (error) {
      console.error(
        "[audio-control-card] Failed to leave current group:",
        error
      );
    }
  }
  /***************************************************************************
   * INDIVIDUAL SPEAKER GROUPING
   ***************************************************************************/
  async _toggleSpeaker(entityId, shouldJoin, leaderId) {
    if (!this._hass) {
      return;
    }

    try {
      if (shouldJoin) {
        const players = this._getMusicAssistantPlayers();

        const targetPlayer = players.find(
          (player) => player.entityId === entityId
        );

        if (targetPlayer && this._isPlayerInUse(targetPlayer)) {
          const confirmed = this._confirmSpeakerTakeover([targetPlayer]);

          if (!confirmed) {
            this._updateSpeakers();
            return;
          }
        }

        await this._hass.callService(
          "media_player",
          "join",
          {
            group_members: [entityId],
          },
          {
            entity_id: leaderId,
          }
        );
      } else {
        await this._hass.callService(
          "media_player",
          "unjoin",
          {},
          {
            entity_id: entityId,
          }
        );
      }
    } catch (error) {
      console.error("[audio-control-card] speaker group change failed:", error);

      this._updateSpeakers();
    }
  }
  /***************************************************************************
   * EVERYWHERE
   ***************************************************************************/
  _isPlayerInUse(player) {
    return new Set(["playing", "paused", "buffering"]).has(
      player?.stateObj?.state
    );
  }
  _confirmSpeakerTakeover(players) {
    if (!players.length) {
      return true;
    }

    const names = players.map(
      (player) => player.stateObj?.attributes?.friendly_name || player.entityId
    );

    const message = [
      players.length === 1
        ? "This speaker is already in use:"
        : "These speakers are already in use:",
      "",
      ...names.map((name) => `• ${name}`),
      "",
      players.length === 1 ? "Take it over?" : "Take them over?",
    ].join("\n");

    return window.confirm(message);
  }
  _updateEverywhere(players, group) {
    const toggle = this.shadowRoot.querySelector(
      ".everywhere-control ha-switch"
    );
    if (!toggle) {
      return;
    }
    const ids = players.map((player) => player.entityId);
    const allSelected =
      ids.length > 1 && ids.every((entityId) => group.members.has(entityId));
    toggle.checked = allSelected;
  }
  async _toggleEverywhere(shouldJoin) {
    if (!this._hass) {
      return;
    }

    const players = this._getMusicAssistantPlayers();

    const group = this._getCurrentGroup(players);

    if (!group.leaderId) {
      return;
    }

    try {
      if (shouldJoin) {
        const toJoin = players
          .map((player) => player.entityId)
          .filter(
            (entityId) =>
              entityId !== group.leaderId && !group.members.has(entityId)
          );

        if (toJoin.length === 0) {
          return;
        }

        const conflicts = players.filter(
          (player) =>
            toJoin.includes(player.entityId) && this._isPlayerInUse(player)
        );

        if (conflicts.length > 0 && !this._confirmSpeakerTakeover(conflicts)) {
          this._updateEverywhere(players, group);

          return;
        }

        await this._hass.callService(
          "media_player",
          "join",
          {
            group_members: toJoin,
          },
          {
            entity_id: group.leaderId,
          }
        );
      } else {
        const toRemove = [...group.members].filter(
          (entityId) => entityId !== group.leaderId
        );

        for (const entityId of toRemove) {
          await this._hass.callService(
            "media_player",
            "unjoin",
            {},
            {
              entity_id: entityId,
            }
          );
        }
      }
    } catch (error) {
      console.error(
        "[audio-control-card] Everywhere group change failed:",
        error
      );

      this._updateEverywhere(players, group);
    }
  }
  /***************************************************************************
   * MEDIA
   ***************************************************************************/
  _updateMedia(force = false) {
    const list = this.shadowRoot.querySelector(".media-list");
    if (!list) {
      return;
    }
    /*************************************************************************
     * TRACKS
     *************************************************************************/
    if (this._selectedCategory === "tracks") {
      if (this._tracksLoaded) {
        if (force || this._renderedCategory !== "tracks") {
          this._renderTracks();
        }
        return;
      }
      if (!this._tracksLoading) {
        this._loadTracks();
      }
      return;
    }
    /*************************************************************************
     * ARTISTS
     *************************************************************************/
    if (this._selectedCategory === "artists") {
      if (this._artistsLoaded) {
        if (force || this._renderedCategory !== "artists") {
          this._renderArtists();
        }
        return;
      }
      if (!this._artistsLoading) {
        this._loadArtists();
      }
      return;
    }
    /*************************************************************************
     * ALBUMS
     *************************************************************************/
    if (this._selectedCategory === "albums") {
      if (this._albumsLoaded) {
        if (force || this._renderedCategory !== "albums") {
          this._renderAlbums();
        }
        return;
      }
      if (!this._albumsLoading) {
        this._loadAlbums();
      }
      return;
    }
    /*************************************************************************
     * PLAYLISTS
     *************************************************************************/
    if (this._selectedCategory === "playlists") {
      if (this._playlistsLoaded) {
        if (force || this._renderedCategory !== "playlists") {
          this._renderPlaylists();
        }
        return;
      }
      if (!this._playlistsLoading) {
        this._loadPlaylists();
      }
      return;
    }
    /*************************************************************************
     * NOT IMPLEMENTED YET
     *************************************************************************/
    const title =
      this._selectedCategory.charAt(0).toUpperCase() +
      this._selectedCategory.slice(1);
    list.innerHTML = `
      <div class="media-placeholder">
        ${title} library not loaded yet
      </div>
    `;
    this._renderedCategory = this._selectedCategory;
  }
  /***************************************************************************
   * LOAD MUSIC ASSISTANT PROVIDERS
   ***************************************************************************/
  async _loadProviders() {
    if (!this._hass || this._providersLoading || this._providersLoaded) {
      return;
    }

    this._providersLoading = true;

    try {
      const providers = await this._hass.connection.sendMessagePromise({
        type: "ma_audiocard/providers",
      });

      this._providers = Array.isArray(providers) ? providers : [];

      this._providersLoaded = true;
      this._providersLoading = false;

      const storagePrefix = `ma-audiocard:${this._config.player}`;

      const savedProviderId = localStorage.getItem(`${storagePrefix}:provider`);

      const savedCategory = localStorage.getItem(`${storagePrefix}:category`);

      const savedProviderIndex = this._providers.findIndex(
        (provider) => provider?.instance_id === savedProviderId
      );

      this._selectedProviderIndex =
        savedProviderIndex >= 0 ? savedProviderIndex : 0;

      const provider = this._getSelectedProvider();

      if (provider?.domain === "siriusxm") {
        this._selectedCategory = savedCategory === "playlists" ? "playlists" : "tracks";
      } else if (
        ["tracks", "artists", "albums", "playlists"].includes(savedCategory)
      ) {
        this._selectedCategory = savedCategory;
      } else {
        this._selectedCategory = "tracks";
      }

      this._updateProviderDisplay();
      this._updateCategories();
      this._resetMediaForProvider();
      this._updateMedia();
    } catch (error) {
      this._providersLoading = false;

      console.error("[ma-audiocard] Failed to load providers:", error);
    }
  }
  /***************************************************************************
   * PROVIDER SELECTION
   ***************************************************************************/
  _getSelectedProvider() {
    if (!this._providers.length) {
      return null;
    }
    return this._providers[this._selectedProviderIndex] || null;
  }
  _saveMediaState() {
    if (!this._config?.player) {
      return;
    }
    const provider = this._getSelectedProvider();
    if (!provider) {
      return;
    }
    const storagePrefix = `ma-audiocard:${this._config.player}`;
    localStorage.setItem(
      `${storagePrefix}:provider`,
      provider.instance_id || ""
    );
    localStorage.setItem(`${storagePrefix}:category`, this._selectedCategory);
  }
  _updateProviderDisplay() {
    const provider = this._getSelectedProvider();
    const label = this.shadowRoot.querySelector(".provider-name");
    if (!provider || !label) {
      return;
    }
    label.textContent =
      provider.default_name || provider.name || provider.domain || "Music";
  }
  _resetMediaForProvider() {
    this._tracks = [];
    this._tracksLoaded = false;
    this._tracksLoading = false;
    this._tracksError = null;
    this._artists = [];
    this._artistsLoaded = false;
    this._artistsLoading = false;
    this._artistsError = null;
    this._albums = [];
    this._albumsLoaded = false;
    this._albumsLoading = false;
    this._albumsError = null;
    this._playlists = [];
    this._playlistsLoaded = false;
    this._playlistsLoading = false;
    this._playlistsError = null;
    this._selectedUri = null;
    this._updatePlayButton();
  }
  _previousProvider() {
    if (this._providers.length < 2) {
      return;
    }
    this._selectedProviderIndex =
      (this._selectedProviderIndex - 1 + this._providers.length) %
      this._providers.length;
    if (this._getSelectedProvider()?.domain === "siriusxm" &&
        !["tracks", "playlists"].includes(this._selectedCategory)) {
      this._selectedCategory = "tracks";
    }
    this._resetMediaForProvider();
    this._saveMediaState();
    this._updateProviderDisplay();
    this._updateCategories();
    this._updateMedia();
  }
  _nextProvider() {
    if (this._providers.length < 2) {
      return;
    }
    this._selectedProviderIndex =
      (this._selectedProviderIndex + 1) % this._providers.length;
    if (this._getSelectedProvider()?.domain === "siriusxm" &&
        !["tracks", "playlists"].includes(this._selectedCategory)) {
      this._selectedCategory = "tracks";
    }
    this._resetMediaForProvider();
    this._saveMediaState();
    this._updateProviderDisplay();
    this._updateCategories();
    this._updateMedia();
  }
  /***************************************************************************
   * LOAD TRACKS / STATIONS
   ***************************************************************************/
  async _loadTracks() {
    if (
      !this._hass ||
      this._tracksLoading
    ) {
      return;
    }

    const provider =
      this._getSelectedProvider();

    const providerId =
      provider?.instance_id ||
      null;

    const isSiriusXm =
      provider?.domain ===
      "siriusxm";

    const mediaLabel =
      isSiriusXm
        ? "Stations"
        : "Tracks";

    this._tracksLoading = true;
    this._tracksError = null;

    const list =
      this.shadowRoot.querySelector(
        ".media-list"
      );

    if (list) {
      list.innerHTML = `
        <div class="media-placeholder">
          Loading ${mediaLabel}...
        </div>
      `;
    }

    if (!providerId) {
      this._tracksLoading = false;
      return;
    }

    try {
      const tracks =
        await this._hass.connection.sendMessagePromise({
          type:
            isSiriusXm
              ? "ma_audiocard/stations"
              : "ma_audiocard/tracks",

          provider:
            providerId,
        });

      this._tracks =
        Array.isArray(tracks)
          ? tracks
          : [];

      this._tracksLoaded = true;
      this._tracksLoading = false;

      if (
        this._selectedCategory ===
        "tracks"
      ) {
        this._renderTracks();
      }

    } catch (error) {
      this._tracksLoading = false;
      this._tracksError = error;

      console.error(
        `[ma-audiocard] Failed to load ${mediaLabel.toLowerCase()}:`,
        error
      );

      if (list) {
        list.innerHTML = `
          <div class="media-placeholder">
            Unable to load ${mediaLabel}
          </div>
        `;
      }
    }
  }
  /***************************************************************************
   * LOAD ARTISTS
   ***************************************************************************/
  async _loadArtists() {
    if (
      !this._hass ||
      this._artistsLoading
    ) {
      return;
    }

    this._artistsLoading = true;
    this._artistsError = null;

    const list =
      this.shadowRoot.querySelector(
        ".media-list"
      );

    if (list) {
      list.innerHTML = `
        <div class="media-placeholder">
          Loading Artists...
        </div>
      `;
    }

    const provider =
      this._getSelectedProvider();

    const providerId =
      provider?.instance_id ||
      null;

    if (!providerId) {
      this._artistsLoading = false;
      return;
    }

    try {
      const artists =
        await this._hass.connection.sendMessagePromise({
          type:
            "ma_audiocard/artists",

          provider:
            providerId,
        });

      this._artists =
        Array.isArray(artists)
          ? artists
          : [];

      this._artistsLoaded = true;
      this._artistsLoading = false;

      if (
        this._selectedCategory ===
        "artists"
      ) {
        this._renderArtists();
      }

    } catch (error) {
      this._artistsLoading = false;
      this._artistsError = error;

      console.error(
        "[ma-audiocard] Failed to load artists:",
        error
      );

      if (list) {
        list.innerHTML = `
          <div class="media-placeholder">
            Unable to load Artists
          </div>
        `;
      }
    }
  }
  /***************************************************************************
   * LOAD ALBUMS
   ***************************************************************************/
  async _loadAlbums() {
    if (
      !this._hass ||
      this._albumsLoading
    ) {
      return;
    }

    this._albumsLoading = true;
    this._albumsError = null;

    const list =
      this.shadowRoot.querySelector(
        ".media-list"
      );

    if (list) {
      list.innerHTML = `
        <div class="media-placeholder">
          Loading Albums...
        </div>
      `;
    }

    const provider =
      this._getSelectedProvider();

    const providerId =
      provider?.instance_id ||
      null;

    if (!providerId) {
      this._albumsLoading = false;
      return;
    }

    try {
      const albums =
        await this._hass.connection.sendMessagePromise({
          type:
            "ma_audiocard/albums",

          provider:
            providerId,
        });

      this._albums =
        Array.isArray(albums)
          ? albums
          : [];

      this._albumsLoaded = true;
      this._albumsLoading = false;

      if (
        this._selectedCategory ===
        "albums"
      ) {
        this._renderAlbums();
      }

    } catch (error) {
      this._albumsLoading = false;
      this._albumsError = error;

      console.error(
        "[ma-audiocard] Failed to load albums:",
        error
      );

      if (list) {
        list.innerHTML = `
          <div class="media-placeholder">
            Unable to load Albums
          </div>
        `;
      }
    }
  }
  /***************************************************************************
   * LOAD PLAYLISTS
   ***************************************************************************/
  async _loadPlaylists() {
    if (
      !this._hass ||
      this._playlistsLoading
    ) {
      return;
    }

    this._playlistsLoading = true;
    this._playlistsError = null;

    const list =
      this.shadowRoot.querySelector(
        ".media-list"
      );

    if (list) {
      list.innerHTML = `
        <div class="media-placeholder">
          Loading Playlists...
        </div>
      `;
    }

    const provider =
      this._getSelectedProvider();

    const providerId =
      provider?.instance_id ||
      null;

    if (!providerId) {
      this._playlistsLoading = false;
      return;
    }

    try {
      const playlists =
        await this._hass.connection.sendMessagePromise({
          type:
            "ma_audiocard/playlists",

          provider:
            providerId,
        });

      this._playlists =
        Array.isArray(playlists)
          ? playlists
          : [];

      this._playlistsLoaded = true;
      this._playlistsLoading = false;

      if (
        this._selectedCategory ===
        "playlists"
      ) {
        this._renderPlaylists();
      }

    } catch (error) {
      this._playlistsLoading = false;
      this._playlistsError = error;

      console.error(
        "[ma-audiocard] Failed to load playlists:",
        error
      );

      if (list) {
        list.innerHTML = `
          <div class="media-placeholder">
            Unable to load Playlists
          </div>
        `;
      }
    }
  }
  /***************************************************************************
   * PLAYLIST ARTWORK
   ***************************************************************************/
  _getPlaylistArtwork(playlist) {
    const candidates = [
      playlist?.image_url,
      playlist?.thumbnail,
      playlist?.image,
      playlist?.metadata?.image,
      playlist?.metadata?.images?.[0],
    ];
    for (const candidate of candidates) {
      const artwork = this._normalizeArtwork(candidate);
      if (artwork) {
        return artwork;
      }
    }
    return null;
  }
  /***************************************************************************
   * PLAYLIST RENDER
   ***************************************************************************/
  _renderPlaylists() {
    const list = this.shadowRoot.querySelector(".media-list");
    if (!list) {
      return;
    }
    this._renderedCategory = "playlists";
    list.innerHTML = "";
    if (this._playlists.length === 0) {
      list.innerHTML = `
        <div class="media-placeholder">
          No Playlists found
        </div>
      `;
      return;
    }
    this._playlists.forEach((playlist) => {
      const uri = playlist?.uri || "";
      if (!uri) {
        return;
      }
      const row = document.createElement("div");
      row.className = "media-row";
      row.dataset.uri = uri;
      if (uri === this._selectedUri) {
        row.classList.add("selected");
      }
      const artCell = document.createElement("div");
      artCell.className = "media-art-cell";
      const artwork = this._getPlaylistArtwork(playlist);
      if (artwork) {
        const img = document.createElement("img");
        img.className = "media-art";
        this._setArtworkSource(
          img,
          artwork
        );
        img.alt = "";
        img.loading = "lazy";
        img.addEventListener(
          "error",
          () => {
            const placeholder = document.createElement("div");
            placeholder.className = "media-art-placeholder";
            img.replaceWith(placeholder);
          },
          {
            once: true,
          }
        );
        artCell.appendChild(img);
      } else {
        const placeholder = document.createElement("div");
        placeholder.className = "media-art-placeholder";
        artCell.appendChild(placeholder);
      }
      const title = document.createElement("div");
      title.className = "media-title";
      title.textContent = playlist?.name || "Unknown Playlist";
      const meta = document.createElement("div");
      meta.className = "media-meta";
      meta.textContent = "Playlist";
      row.addEventListener("click", () => {
        this._selectTrack(uri);
      });
      row.appendChild(artCell);
      row.appendChild(title);
      row.appendChild(meta);
      list.appendChild(row);
    });
  }
  /***************************************************************************
   * ALBUM ARTWORK
   ***************************************************************************/
  _getAlbumArtwork(album) {
    const candidates = [
      album?.image_url,
      album?.thumbnail,
      album?.image,
      album?.metadata?.image,
      album?.metadata?.images?.[0],
    ];
    for (const candidate of candidates) {
      const artwork = this._normalizeArtwork(candidate);
      if (artwork) {
        return artwork;
      }
    }
    return null;
  }
  /***************************************************************************
   * ALBUM RENDER
   ***************************************************************************/
  _renderAlbums() {
    const list = this.shadowRoot.querySelector(".media-list");
    if (!list) {
      return;
    }
    this._renderedCategory = "albums";
    list.innerHTML = "";
    if (this._albums.length === 0) {
      list.innerHTML = `
        <div class="media-placeholder">
          No Albums found
        </div>
      `;
      return;
    }
    this._albums.forEach((album) => {
      const uri = album?.uri || "";
      if (!uri) {
        return;
      }
      const row = document.createElement("div");
      row.className = "media-row";
      row.dataset.uri = uri;
      if (uri === this._selectedUri) {
        row.classList.add("selected");
      }
      const artCell = document.createElement("div");
      artCell.className = "media-art-cell";
      const artwork = this._getAlbumArtwork(album);
      if (artwork) {
        const img = document.createElement("img");
        img.className = "media-art";
        this._setArtworkSource(
          img,
          artwork
        );
        img.alt = "";
        img.loading = "lazy";
        img.addEventListener(
          "error",
          () => {
            const placeholder = document.createElement("div");
            placeholder.className = "media-art-placeholder";
            img.replaceWith(placeholder);
          },
          {
            once: true,
          }
        );
        artCell.appendChild(img);
      } else {
        const placeholder = document.createElement("div");
        placeholder.className = "media-art-placeholder";
        artCell.appendChild(placeholder);
      }
      const title = document.createElement("div");
      title.className = "media-title";
      title.textContent = album?.name || "Unknown Album";
      const meta = document.createElement("div");
      meta.className = "media-meta";
      meta.textContent = album?.artist_name || "Album";
      row.addEventListener("click", () => {
        this._selectTrack(uri);
      });
      row.appendChild(artCell);
      row.appendChild(title);
      row.appendChild(meta);
      list.appendChild(row);
    });
  }
  /***************************************************************************
   * ARTWORK
   ***************************************************************************/
  _normalizeArtwork(value) {
    if (!value) {
      return null;
    }

    if (typeof value === "string") {
      const clean = value.trim();
      return clean || null;
    }

    if (typeof value === "object") {
      if (value.proxy_id) {
        return `ma-proxy:${value.proxy_id}`;
      }

      return (
        value.path ||
        value.url ||
        value.image_url ||
        value.thumbnail ||
        null
      );
    }

    return null;
  }
  async _resolveArtworkUrl(artwork) {
    if (!artwork) {
      return null;
    }

    if (
      typeof artwork !== "string" ||
      !artwork.startsWith("ma-proxy:")
    ) {
      return artwork;
    }

    const proxyId =
      artwork.slice(
        "ma-proxy:".length
      );

    if (!proxyId) {
      return null;
    }

    const cached =
      this._artworkUrlCache.get(
        proxyId
      );

    const now =
      Date.now();

    if (
      cached &&
      cached.expiresAt > now
    ) {
      return cached.url;
    }

    const result =
      await this._hass.connection.sendMessagePromise({
        type: "auth/sign_path",

        path:
          `/api/ma_audiocard/image/` +
          encodeURIComponent(proxyId),

        expires: 300,
      });

    const signedPath =
      result?.path ||
      null;

    if (!signedPath) {
      return null;
    }

    const url =
      signedPath.startsWith("http://") ||
      signedPath.startsWith("https://")
        ? signedPath
        : `${window.location.origin}${signedPath}`;

    this._artworkUrlCache.set(
      proxyId,
      {
        url,
        expiresAt:
          now + 240000,
      }
    );

    return url;
  }

  async _setArtworkSource(
    img,
    artwork
  ) {
    try {
      const url =
        await this._resolveArtworkUrl(
          artwork
        );

      if (
        !url ||
        !img.isConnected
      ) {
        return;
      }

      img.src =
        url;

    } catch (error) {
      console.error(
        "[ma-audiocard] Failed to resolve artwork:",
        error
      );

      if (img.isConnected) {
        const placeholder =
          document.createElement(
            "div"
          );

        placeholder.className =
          "media-art-placeholder";

        img.replaceWith(
          placeholder
        );
      }
    }
  }

  _getTrackArtwork(track) {
    const candidates = [
      track?.image_url,
      track?.thumbnail,
      track?.image,
      track?.metadata?.image,
      track?.metadata?.images?.[0],
      track?.provider_mappings?.[0]?.image,
      track?.provider_mappings?.[0]?.images?.[0],
    ];

    for (const candidate of candidates) {
      const artwork =
        this._normalizeArtwork(
          candidate
        );

      if (artwork) {
        return artwork;
      }
    }

    return null;
  }
  /***************************************************************************
   * ARTIST ARTWORK
   ***************************************************************************/
  _getArtistArtwork(artist) {
    const candidates = [
      artist?.image_url,
      artist?.thumbnail,
      artist?.image,
      artist?.metadata?.image,
      artist?.metadata?.images?.[0],
    ];
    for (const candidate of candidates) {
      const artwork = this._normalizeArtwork(candidate);
      if (artwork) {
        return artwork;
      }
    }
    return null;
  }
  /***************************************************************************
   * ARTIST RENDER
   ***************************************************************************/
  _renderArtists() {
    const list = this.shadowRoot.querySelector(".media-list");
    if (!list) {
      return;
    }
    this._renderedCategory = "artists";
    list.innerHTML = "";
    if (this._artists.length === 0) {
      list.innerHTML = `
        <div class="media-placeholder">
          No favorite Artists found
        </div>
      `;
      return;
    }
    this._artists.forEach((artist) => {
      const uri = artist?.uri || "";
      if (!uri) {
        return;
      }
      const row = document.createElement("div");
      row.className = "media-row";
      row.dataset.uri = uri;
      if (uri === this._selectedUri) {
        row.classList.add("selected");
      }
      /*********************************************************************
       * ARTWORK
       *********************************************************************/
      const artCell = document.createElement("div");
      artCell.className = "media-art-cell";
      const artwork = this._getArtistArtwork(artist);
      if (artwork) {
        const img = document.createElement("img");
        img.className = "media-art";
        this._setArtworkSource(
          img,
          artwork
        );
        img.alt = "";
        img.loading = "lazy";
        img.addEventListener(
          "error",
          () => {
            const placeholder = document.createElement("div");
            placeholder.className = "media-art-placeholder";
            img.replaceWith(placeholder);
          },
          {
            once: true,
          }
        );
        artCell.appendChild(img);
      } else {
        const placeholder = document.createElement("div");
        placeholder.className = "media-art-placeholder";
        artCell.appendChild(placeholder);
      }
      /*********************************************************************
       * NAME
       *********************************************************************/
      const title = document.createElement("div");
      title.className = "media-title";
      title.textContent = artist?.name || "Unknown Artist";
      /*********************************************************************
       * META
       *********************************************************************/
      const meta = document.createElement("div");
      meta.className = "media-meta";
      meta.textContent = "Artist";
      /*********************************************************************
       * SELECT
       *********************************************************************/
      row.addEventListener("click", () => {
        this._selectTrack(uri);
      });
      row.appendChild(artCell);
      row.appendChild(title);
      row.appendChild(meta);
      list.appendChild(row);
    });
  }
  /***************************************************************************
   * TRACK META
   ***************************************************************************/
  _getTrackMeta(track) {
    const artists = Array.isArray(track?.artists)
      ? track.artists
          .map((artist) => artist?.name)
          .filter(Boolean)
          .join(" / ")
      : "";
    const album = track?.album?.name || "";
    if (artists && album) {
      return `${artists} · ${album}`;
    }
    return artists || album || "";
  }
  /***************************************************************************
   * TRACK RENDER
   ***************************************************************************/
  _renderTracks() {
    const list = this.shadowRoot.querySelector(".media-list");
    if (!list) {
      return;
    }
    this._renderedCategory = "tracks";
    list.innerHTML = "";
    if (this._tracks.length === 0) {
      list.innerHTML = `
        <div class="media-placeholder">
          ${
            this._getSelectedProvider()?.domain === "siriusxm"
              ? "No Stations found"
              : "No favorite Tracks found"
          }
        </div>
      `;
      return;
    }
    this._tracks.forEach((track) => {
      const uri = track?.uri || "";
      if (!uri) {
        return;
      }
      const row = document.createElement("div");
      row.className = "media-row";
      row.dataset.uri = uri;
      if (uri === this._selectedUri) {
        row.classList.add("selected");
      }
      /*********************************************************************
       * ARTWORK
       *********************************************************************/
      const artCell = document.createElement("div");
      artCell.className = "media-art-cell";
      const artwork = this._getTrackArtwork(track);
      if (artwork) {
        const img = document.createElement("img");
        img.className = "media-art";
        this._setArtworkSource(
          img,
          artwork
        );
        img.alt = "";
        img.loading = "lazy";
        img.addEventListener(
          "error",
          () => {
            const placeholder = document.createElement("div");
            placeholder.className = "media-art-placeholder";
            img.replaceWith(placeholder);
          },
          {
            once: true,
          }
        );
        artCell.appendChild(img);
      } else {
        const placeholder = document.createElement("div");
        placeholder.className = "media-art-placeholder";
        artCell.appendChild(placeholder);
      }
      /*********************************************************************
       * TITLE
       *********************************************************************/
      const title = document.createElement("div");
      title.className = "media-title";
      title.textContent = track?.name || "Unknown Track";
      /*********************************************************************
       * META
       *********************************************************************/
      const meta = document.createElement("div");
      meta.className = "media-meta";
      meta.textContent = this._getTrackMeta(track);
      /*********************************************************************
       * SELECT
       *********************************************************************/
      row.addEventListener("click", () => {
        this._selectTrack(uri);
      });
      row.appendChild(artCell);
      row.appendChild(title);
      row.appendChild(meta);
      list.appendChild(row);
    });
  }
  /***************************************************************************
   * SELECT TRACK
   ***************************************************************************/
  _selectTrack(uri) {
    this._selectedUri = uri;
    this.shadowRoot.querySelectorAll(".media-row").forEach((row) => {
      row.classList.toggle("selected", row.dataset.uri === uri);
    });
    this._updatePlayButton();
  }
  /***************************************************************************
   * PLAY
   ***************************************************************************/
  _updatePlayButton() {
    const playButton = this.shadowRoot.querySelector(".play-button");
    const dstmButton = this.shadowRoot.querySelector(".dstm-button");
    const provider = this._getSelectedProvider();
    const isSiriusXm = provider?.domain === "siriusxm";
    const playDisabled = !this._selectedUri;
    const dstmDisabled = !this._selectedUri || isSiriusXm;
    if (playButton) {
      playButton.classList.toggle("disabled", playDisabled);
    }
    if (dstmButton) {
      dstmButton.classList.toggle("disabled", dstmDisabled);
    }
  }
  async _playSelected() {
    if (!this._hass || !this._selectedUri) {
      return;
    }
    try {
      await this._hass.callService(
        "media_player",
        "play_media",
        {
          media_content_id: this._selectedUri,
          media_content_type: "music",
          enqueue: "replace",
        },
        {
          entity_id: this._config.player,
        }
      );
      await this._setDstm(false);
      await this._closePopup();
    } catch (error) {
      console.error("[audio-control-card] PLAY failed:", error);
    }
  }
  /***************************************************************************
   * DSTM CONTROL
   ***************************************************************************/
  async _setDstm(enabled) {
    if (!this._hass) {
      return;
    }

    let queueId =
      null;

    for (
      let attempt = 0;
      attempt < 5;
      attempt++
    ) {
      const player =
        this._hass.states[
          this._config.player
        ];

      queueId =
        player?.attributes
          ?.active_queue ||
        null;

      if (queueId) {
        break;
      }

      await new Promise(
        (resolve) =>
          setTimeout(
            resolve,
            200
          )
      );
    }

    if (!queueId) {
      throw new Error(
        "Music Assistant active_queue is unavailable"
      );
    }

    await this._hass.connection.sendMessagePromise({
      type:
        "ma_audiocard/autoplay",

      queue_id:
        queueId,

      enabled:
        enabled,
    });
  }

  /***************************************************************************
   * CLOSE POPUP
   ***************************************************************************/
  async _closePopup() {
    if (
      !window.browser_mod ||
      typeof window.browser_mod.closePopup !== "function"
    ) {
      return;
    }

    await window.browser_mod.closePopup({
      tag: "audiocontrol",
    });
  }

  /***************************************************************************
   * PLAY WITH DON'T STOP THE MUSIC
   ***************************************************************************/
  async _playSelectedWithDstm() {
    if (!this._hass || !this._selectedUri) {
      return;
    }
    try {
      await this._hass.callService(
        "media_player",
        "play_media",
        {
          media_content_id: this._selectedUri,
          media_content_type: "music",
          enqueue: "replace",
        },
        {
          entity_id: this._config.player,
        }
      );
      await this._setDstm(true);
      await this._closePopup();
    } catch (error) {
      console.error("[audio-control-card] DSTM playback failed:", error);
    }
  }
}
/******************************************************************************
 * REGISTER
 ******************************************************************************/
if (!customElements.get("ma-audiocard-control")) {
  customElements.define("ma-audiocard-control", MusicAssistantAudioControl);
}

class MusicAssistantAudioCard extends HTMLElement {
  setConfig(config) {
    if (!config.entity) {
      throw new Error("ma-audiocard requires an entity");
    }
    this.config = {
      ...config,
    };
    if (!this.shadowRoot) {
      this.attachShadow({ mode: "open" });
    }
  }
  set hass(hass) {
    this._hass = hass;
    const entity = hass.states[this.config.entity];
    if (!entity) {
      this.shadowRoot.innerHTML = `
        <ha-card>
          <div style="padding: 16px;">
            Entity not found: ${this.config.entity}
          </div>
        </ha-card>
      `;
      return;
    }
    this._render(entity);
  }
  getCardSize() {
    return 3;
  }
  _render(entity) {
    const attr = entity.attributes;
    const title = attr.media_title || "Nothing Playing";
    const artist = attr.media_artist || "";
    const album = attr.media_album_name || "";
    const volume = Math.round(Number(attr.volume_level || 0) * 100);
    const artwork = attr.entity_picture
      ? this._hass.hassUrl(attr.entity_picture)
      : "";
    const playing = entity.state === "playing";
    const signature = JSON.stringify([this.config.entity, title, artist, album, volume, artwork, playing]);
    if (this._cardSignature === signature && this.shadowRoot.querySelector(".player")) return;
    this._cardSignature = signature;
    this.shadowRoot.innerHTML = `
      <style>
        :host {
          display: block;
          width: 100%;
        }
        ha-card {
          position: relative;
          overflow: hidden;
          min-height: 210px;
          height: 210px;
          border-radius: 18px;
          color: white;
          box-shadow: none;
          background:
            linear-gradient(
              rgba(0,0,0,.55),
              rgba(0,0,0,.55)
            ),
            linear-gradient(
              90deg,
              rgba(0,0,0,.10) 0%,
              rgba(0,0,0,.12) 28%,
              rgba(0,0,0,.42) 55%,
              rgba(5,7,10,.85) 78%,
              rgba(5,7,10,.98) 100%
            ),
            ${
              artwork
                ? `url("${artwork}")`
                : "linear-gradient(135deg, #2a2a2a, #101214)"
            };
          background-size: cover;
          background-position: center;
        }
        .card {
          display: grid;
          grid-template-columns:
            minmax(0, 1fr)
            92px;
          height: 100%;
          min-height: 0;
        }
        /* ============================================================
         * PLAYER SIDE
         * ============================================================ */
        .player {
          min-width: 0;
          min-height: 0;
          display: grid;
          grid-template-rows:
            auto
            minmax(0, 1fr);
          padding:
            16px
            18px
            16px
            18px;
        }
        /* ============================================================
         * METADATA
         * ============================================================ */
        .metadata {
          min-width: 0;
        }
        .title {
          font-size: 18px;
          font-weight: 700;
          line-height: 1.1;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          text-shadow:
            0 2px 6px rgba(0,0,0,.72);
        }
        .artist {
          margin-top: 4px;
          font-size: 14px;
          font-weight: 500;
          line-height: 1.15;
          color:
            var(--primary-color);
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          text-shadow:
            0 1px 5px rgba(0,0,0,.75);
        }
        .album {
          margin-top: 3px;
          font-size: 11px;
          font-weight: 400;
          line-height: 1.15;
          color:
            rgba(255,255,255,.72);
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          text-shadow:
            0 1px 5px rgba(0,0,0,.75);
        }
        /* ============================================================
         * TRANSPORT
         *
         * Only actual transport buttons intercept popup taps.
         * ============================================================ */
        .transport-wrap {
          min-height: 0;
          display: flex;
          align-items: flex-end;
          justify-content: center;
          padding:
            14px
            22px
            8px
            22px;
          margin:
            -14px
            -22px
            -8px
            -22px;
          position: relative;
          z-index: 2;
        }
        .transport {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 12px;
        }
        .transport-button {
          appearance: none;
          width: 44px;
          height: 44px;
          padding: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          border:
            1px solid rgba(255,255,255,.20);
          border-radius: 50%;
          background:
            rgba(15,15,15,.50);
          color: white;
          cursor: pointer;
          backdrop-filter:
            blur(5px);
          -webkit-backdrop-filter:
            blur(5px);
          transition:
            transform .10s ease,
            background .10s ease;
        }
        .transport-button:active {
          transform:
            scale(.92);
        }
        .transport-button ha-icon {
          --mdc-icon-size:
            23px;
        }
        .transport-button.play {
          width: 54px;
          height: 54px;
          border-color:
            var(--primary-color);
          background:
            rgba(12,15,18,.66);
          box-shadow:
            0 0 14px
            color-mix(
              in srgb,
              var(--primary-color) 32%,
              transparent
            );
        }
        .transport-button.play ha-icon {
          --mdc-icon-size:
            28px;
        }
        /* ============================================================
         * VOLUME SIDE
         * ============================================================ */
        .volume {
          min-height: 0;
          display: flex;
          flex-direction: column;
          align-items: center;
          padding:
            13px
            8px
            11px
            8px;
          border-left:
            1px solid rgba(255,255,255,.13);
          background:
            rgba(2,5,8,.30);
        }
        .volume-title {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 3px;
          font-size: 9px;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing:
            .04em;
          color:
            rgba(255,255,255,.68);
        }
        .volume-title ha-icon {
          --mdc-icon-size:
            15px;
        }
        .volume-slider-wrap {
          flex: 1;
          width: 100%;
          min-height: 0;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .volume-slider {
          width: 118px;
          height: 18px;
          margin: 0;
          transform:
            rotate(-90deg);
          cursor: pointer;
          accent-color:
            var(--primary-color);
        }
        .volume-value {
          font-size: 14px;
          font-weight: 600;
          line-height: 1;
          color:
            var(--primary-color);
        }
        /* ============================================================
         * EXTRA-TIGHT MODE
         * ============================================================ */
        @media (max-width: 600px) {
          ha-card {
            min-height: 195px;
            height: 195px;
          }
          .card {
            grid-template-columns:
              minmax(0, 1fr)
              84px;
          }
          .player {
            padding:
              14px
              15px
              14px
              15px;
          }
          .title {
            font-size: 16px;
          }
          .artist {
            font-size: 13px;
          }
          .album {
            font-size: 10px;
          }
          .volume-slider {
            width: 105px;
          }
        }
      </style>
      <ha-card>
        <div class="card">
          <div class="player">
            <div class="metadata">
              <div class="title">
                ${this._escape(title)}
              </div>
              ${
                artist
                  ? `
                    <div class="artist">
                      ${this._escape(artist)}
                    </div>
                  `
                  : ""
              }
              ${
                album
                  ? `
                    <div class="album">
                      ${this._escape(album)}
                    </div>
                  `
                  : ""
              }
            </div>
            <div class="transport-wrap">
              <div class="transport">
                <button
                  class="transport-button previous"
                  aria-label="Previous track"
                >
                  <ha-icon
                    icon="mdi:skip-previous"
                  ></ha-icon>
                </button>
                <button
                  class="transport-button play"
                  aria-label="${playing ? "Pause" : "Play"}"
                >
                  <ha-icon
                    icon="${playing ? "mdi:pause" : "mdi:play"}"
                  ></ha-icon>
                </button>
                <button
                  class="transport-button next"
                  aria-label="Next track"
                >
                  <ha-icon
                    icon="mdi:skip-next"
                  ></ha-icon>
                </button>
              </div>
            </div>
          </div>
          <div class="volume">
            <div class="volume-title">
              <ha-icon
                icon="mdi:volume-high"
              ></ha-icon>
              <span>
                Volume
              </span>
            </div>
            <div class="volume-slider-wrap">
              <input
                class="volume-slider"
                type="range"
                min="0"
                max="100"
                step="1"
                value="${volume}"
                aria-label="Volume"
              >
            </div>
            <div class="volume-value">
              ${volume}%
            </div>
          </div>
        </div>
      </ha-card>
    `;
    this._bindEvents();
  }
  _bindEvents() {
    const root = this.shadowRoot;
    /*
     * Open the Audio popup anywhere on the player side,
     * except on the actual transport buttons.
     *
     * The Volume area is a sibling of .player, so it never
     * reaches this listener.
     */
    root.querySelector(".player")?.addEventListener("click", (event) => {
      const target = event.target;
      if (target instanceof Element && target.closest(".transport-button")) {
        return;
      }
      this._openAudioPopup();
    });
    /*
     * TRANSPORT
     */
    root.querySelector(".previous")?.addEventListener("click", () => {
      this._call("media_previous_track");
    });
    root.querySelector(".play")?.addEventListener("click", () => {
      this._call("media_play_pause");
    });
    root.querySelector(".next")?.addEventListener("click", () => {
      this._call("media_next_track");
    });
    /*
     * VOLUME
     */
    const slider = root.querySelector(".volume-slider");
    const value = root.querySelector(".volume-value");
    slider?.addEventListener("input", (event) => {
      const newVolume = Number(event.target.value);
      if (value) {
        value.textContent = `${newVolume}%`;
      }
    });
    slider?.addEventListener("change", (event) => {
      const newVolume = Number(event.target.value) / 100;
      this._hass.callService("media_player", "volume_set", {
        entity_id: this.config.entity,
        volume_level: newVolume,
      });
    });
  }
  _openAudioPopup() {
    if (!window.browser_mod) {
      console.error(
        "[ma-audiocard] Browser Mod is required."
      );

      return;
    }

    const popupCards = [];

    const hasIdleTimeout =
      Boolean(
        customElements.get(
          "browsermod-popupidletimeout"
        )
      );

    if (hasIdleTimeout) {
      popupCards.push({
        type:
          "custom:browsermod-popupidletimeout",

        timeout:
          15000,

        tag:
          "audiocontrol",

        debug:
          false,
      });
    } else {
      if (
        !MusicAssistantAudioCard
          ._idleTimeoutWarningShown
      ) {
        console.warn(
          "[ma-audiocard] browsermod-popupidletimeout is not installed; popup idle timeout is disabled."
        );

        MusicAssistantAudioCard
          ._idleTimeoutWarningShown = true;
      }
    }

    popupCards.push({
      type:
        "custom:ma-audiocard-control",

      player:
        this.config.entity,
    });

    const event =
      new CustomEvent(
        "ll-custom",
        {
          detail: {
            browser_mod: {
              service:
                "browser_mod.popup",

              data: {
                title:
                  "Audio",

                tag:
                  "audiocontrol",

                size:
                  "wide",

                content: {
                  type:
                    "vertical-stack",

                  cards:
                    popupCards,
                },

                card_mod: {
                  style: `
                    .content {
                      width: 100% !important;
                    }

                    .container {
                      padding-top: 0 !important;
                      padding-bottom: 0 !important;
                      box-sizing: border-box;
                    }
                  `,
                },
              },
            },
          },

          bubbles:
            true,

          composed:
            true,
        }
      );

    this.dispatchEvent(
      event
    );
  }
  _call(service) {
    this._hass.callService("media_player", service, {
      entity_id: this.config.entity,
    });
  }
  _escape(value) {
    return String(value)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }
}
if (!customElements.get("ma-audiocard")) {
  customElements.define("ma-audiocard", MusicAssistantAudioCard);
}

window.customCards = window.customCards || [];

if (!window.customCards.some((card) => card.type === "ma-audiocard")) {
  window.customCards.push({
    type: "ma-audiocard",
    name: "Music Assistant Audio Card",
    description: "Music Assistant player and library control.",
    preview: false,
  });
}
