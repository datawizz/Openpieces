export enum ActivepiecesClientEventName {
  CLIENT_INIT = 'CLIENT_INIT',
  CLIENT_ROUTE_CHANGED = 'CLIENT_ROUTE_CHANGED',
  CLIENT_AUTHENTICATION_SUCCESS = 'CLIENT_AUTHENTICATION_SUCCESS',
  CLIENT_AUTHENTICATION_FAILED = 'CLIENT_AUTHENTICATION_FAILED',
  CLIENT_CONFIGURATION_FINISHED = 'CLIENT_CONFIGURATION_FINISHED',
  CLIENT_NEW_CONNECTION_DIALOG_CLOSED = 'CLIENT_NEW_CONNECTION_DIALOG_CLOSED',
  CLIENT_SHOW_CONNECTION_IFRAME = 'CLIENT_SHOW_CONNECTION_IFRAME',
  CLIENT_CONNECTION_PIECE_NOT_FOUND = 'CLIENT_CONNECTION_PIECE_NOT_FOUND',
  CLIENT_CONNECTION_NAME_IS_INVALID = 'CLIENT_CONNECTION_NAME_IS_INVALID',
  CLIENT_BUILDER_HOME_BUTTON_CLICKED = 'CLIENT_BUILDER_HOME_BUTTON_CLICKED',
}

export enum ActivepiecesVendorEventName {
  VENDOR_INIT = 'VENDOR_INIT',
  VENDOR_ROUTE_CHANGED = 'VENDOR_ROUTE_CHANGED',
}

export const NEW_CONNECTION_QUERY_PARAMS = {
  name: 'name',
  connectionName: 'connectionName',
  randomId: 'randomId',
} as const;

export type ActivepiecesClientInit = {
  type: ActivepiecesClientEventName.CLIENT_INIT;
  data: Record<string, never>;
};

export type ActivepiecesClientAuthenticationSuccess = {
  type: ActivepiecesClientEventName.CLIENT_AUTHENTICATION_SUCCESS;
  data: Record<string, never>;
};

export type ActivepiecesClientAuthenticationFailed = {
  type: ActivepiecesClientEventName.CLIENT_AUTHENTICATION_FAILED;
  data: unknown;
};

export type ActivepiecesClientConfigurationFinished = {
  type: ActivepiecesClientEventName.CLIENT_CONFIGURATION_FINISHED;
  data: Record<string, never>;
};

export type ActivepiecesNewConnectionDialogClosed = {
  type: ActivepiecesClientEventName.CLIENT_NEW_CONNECTION_DIALOG_CLOSED;
  data: {
    connection?: {
      id: string;
      name: string;
    };
  };
};

export type ActivepiecesClientShowConnectionIframe = {
  type: ActivepiecesClientEventName.CLIENT_SHOW_CONNECTION_IFRAME;
  data: Record<string, never>;
};

export type ActivepiecesClientConnectionPieceNotFound = {
  type: ActivepiecesClientEventName.CLIENT_CONNECTION_PIECE_NOT_FOUND;
  data: {
    error: string;
  };
};

export type ActivepiecesClientConnectionNameIsInvalid = {
  type: ActivepiecesClientEventName.CLIENT_CONNECTION_NAME_IS_INVALID;
  data: {
    error: string;
  };
};

export type ActivepiecesVendorInit = {
  type: ActivepiecesVendorEventName.VENDOR_INIT;
  data: {
    jwtToken: string;
    mode?: string;
    locale?: string;
    initialRoute?: string;
    hideSidebar?: boolean;
    hideFlowNameInBuilder?: boolean;
    disableNavigationInBuilder?: boolean | 'keep_home_button_only';
    hideFolders?: boolean;
    sdkVersion?: string;
    fontUrl?: string;
    fontFamily?: string;
    hideExportAndImportFlow?: boolean;
    emitHomeButtonClickedEvent?: boolean;
    homeButtonIcon?: string;
    hideDuplicateFlow?: boolean;
    hideFlowsPageNavbar?: boolean;
    hidePageHeader?: boolean;
  };
};

export type ActivepiecesVendorRouteChanged = {
  type: ActivepiecesVendorEventName.VENDOR_ROUTE_CHANGED;
  data: {
    vendorRoute: string;
  };
};
