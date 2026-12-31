/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as HercomEmailOtp from "../HercomEmailOtp.js";
import type * as accountCleanup from "../accountCleanup.js";
import type * as accountDeletion from "../accountDeletion.js";
import type * as adminLogs from "../adminLogs.js";
import type * as appErrors from "../appErrors.js";
import type * as auth from "../auth.js";
import type * as authOtpMail from "../authOtpMail.js";
import type * as corporateQuotes from "../corporateQuotes.js";
import type * as crons from "../crons.js";
import type * as data_countryCatalog from "../data/countryCatalog.js";
import type * as data_limaZones from "../data/limaZones.js";
import type * as data_peruLocations from "../data/peruLocations.js";
import type * as districtPricingRules from "../districtPricingRules.js";
import type * as driverApplications from "../driverApplications.js";
import type * as driverMoney from "../driverMoney.js";
import type * as driverWallets from "../driverWallets.js";
import type * as drivers from "../drivers.js";
import type * as factiliza from "../factiliza.js";
import type * as geo from "../geo.js";
import type * as http from "../http.js";
import type * as lib_adminAccess from "../lib/adminAccess.js";
import type * as lib_advanceDeadline from "../lib/advanceDeadline.js";
import type * as lib_age from "../lib/age.js";
import type * as lib_auth from "../lib/auth.js";
import type * as lib_commissionTiers from "../lib/commissionTiers.js";
import type * as lib_constants from "../lib/constants.js";
import type * as lib_dniLookupTypes from "../lib/dniLookupTypes.js";
import type * as lib_driverFare from "../lib/driverFare.js";
import type * as lib_driverLocation from "../lib/driverLocation.js";
import type * as lib_driverOfferDiscovery from "../lib/driverOfferDiscovery.js";
import type * as lib_driverPayout from "../lib/driverPayout.js";
import type * as lib_driverPublicPhoto from "../lib/driverPublicPhoto.js";
import type * as lib_driverTopUpPackages from "../lib/driverTopUpPackages.js";
import type * as lib_emailOtp from "../lib/emailOtp.js";
import type * as lib_ensureAuthUser from "../lib/ensureAuthUser.js";
import type * as lib_factilizaResponse from "../lib/factilizaResponse.js";
import type * as lib_fetchFactilizaDni from "../lib/fetchFactilizaDni.js";
import type * as lib_fetchFactilizaLicense from "../lib/fetchFactilizaLicense.js";
import type * as lib_fetchVerificaPeDni from "../lib/fetchVerificaPeDni.js";
import type * as lib_fetchVerificaPeLicense from "../lib/fetchVerificaPeLicense.js";
import type * as lib_firstTrips from "../lib/firstTrips.js";
import type * as lib_geoDistance from "../lib/geoDistance.js";
import type * as lib_gmailSmtp from "../lib/gmailSmtp.js";
import type * as lib_googleUserProfile from "../lib/googleUserProfile.js";
import type * as lib_identity from "../lib/identity.js";
import type * as lib_identityServiceErrors from "../lib/identityServiceErrors.js";
import type * as lib_licenseLookupTypes from "../lib/licenseLookupTypes.js";
import type * as lib_liveShare from "../lib/liveShare.js";
import type * as lib_markets from "../lib/markets.js";
import type * as lib_mercadopago from "../lib/mercadopago.js";
import type * as lib_money from "../lib/money.js";
import type * as lib_nightRate from "../lib/nightRate.js";
import type * as lib_offerLimits from "../lib/offerLimits.js";
import type * as lib_offerRadiusOptions from "../lib/offerRadiusOptions.js";
import type * as lib_parsePeruBirthDate from "../lib/parsePeruBirthDate.js";
import type * as lib_personName from "../lib/personName.js";
import type * as lib_pickApiString from "../lib/pickApiString.js";
import type * as lib_pickupLeaveWindow from "../lib/pickupLeaveWindow.js";
import type * as lib_pricing from "../lib/pricing.js";
import type * as lib_promotions from "../lib/promotions.js";
import type * as lib_quoteIdentity from "../lib/quoteIdentity.js";
import type * as lib_quotePdf from "../lib/quotePdf.js";
import type * as lib_regionFilters from "../lib/regionFilters.js";
import type * as lib_reniecDriverQuota from "../lib/reniecDriverQuota.js";
import type * as lib_serviceClosure from "../lib/serviceClosure.js";
import type * as lib_serviceRouteArchive from "../lib/serviceRouteArchive.js";
import type * as lib_serviceStops from "../lib/serviceStops.js";
import type * as lib_statusLabels from "../lib/statusLabels.js";
import type * as lib_tripCallWindow from "../lib/tripCallWindow.js";
import type * as lib_vehicleChecklistPhotos from "../lib/vehicleChecklistPhotos.js";
import type * as lib_walletLedger from "../lib/walletLedger.js";
import type * as markets from "../markets.js";
import type * as mercadopagoWebhookHttp from "../mercadopagoWebhookHttp.js";
import type * as notifications from "../notifications.js";
import type * as oauthAppReturnHtml from "../oauthAppReturnHtml.js";
import type * as oauthAppReturnHttp from "../oauthAppReturnHttp.js";
import type * as oauthHandoff from "../oauthHandoff.js";
import type * as payments from "../payments.js";
import type * as payouts from "../payouts.js";
import type * as promotions from "../promotions.js";
import type * as quoteMail from "../quoteMail.js";
import type * as ratingTags from "../ratingTags.js";
import type * as reniec from "../reniec.js";
import type * as savedPlaces from "../savedPlaces.js";
import type * as serviceChecklists from "../serviceChecklists.js";
import type * as serviceExtensions from "../serviceExtensions.js";
import type * as serviceMessages from "../serviceMessages.js";
import type * as serviceOffers from "../serviceOffers.js";
import type * as serviceRatings from "../serviceRatings.js";
import type * as serviceRouteArchives from "../serviceRouteArchives.js";
import type * as serviceTracking from "../serviceTracking.js";
import type * as services from "../services.js";
import type * as support from "../support.js";
import type * as tripCalls from "../tripCalls.js";
import type * as tripSummary from "../tripSummary.js";
import type * as users from "../users.js";
import type * as verificape from "../verificape.js";
import type * as walletMaintenance from "../walletMaintenance.js";
import type * as walletTopUpOrders from "../walletTopUpOrders.js";
import type * as walletTopUps from "../walletTopUps.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  HercomEmailOtp: typeof HercomEmailOtp;
  accountCleanup: typeof accountCleanup;
  accountDeletion: typeof accountDeletion;
  adminLogs: typeof adminLogs;
  appErrors: typeof appErrors;
  auth: typeof auth;
  authOtpMail: typeof authOtpMail;
  corporateQuotes: typeof corporateQuotes;
  crons: typeof crons;
  "data/countryCatalog": typeof data_countryCatalog;
  "data/limaZones": typeof data_limaZones;
  "data/peruLocations": typeof data_peruLocations;
  districtPricingRules: typeof districtPricingRules;
  driverApplications: typeof driverApplications;
  driverMoney: typeof driverMoney;
  driverWallets: typeof driverWallets;
  drivers: typeof drivers;
  factiliza: typeof factiliza;
  geo: typeof geo;
  http: typeof http;
  "lib/adminAccess": typeof lib_adminAccess;
  "lib/advanceDeadline": typeof lib_advanceDeadline;
  "lib/age": typeof lib_age;
  "lib/auth": typeof lib_auth;
  "lib/commissionTiers": typeof lib_commissionTiers;
  "lib/constants": typeof lib_constants;
  "lib/dniLookupTypes": typeof lib_dniLookupTypes;
  "lib/driverFare": typeof lib_driverFare;
  "lib/driverLocation": typeof lib_driverLocation;
  "lib/driverOfferDiscovery": typeof lib_driverOfferDiscovery;
  "lib/driverPayout": typeof lib_driverPayout;
  "lib/driverPublicPhoto": typeof lib_driverPublicPhoto;
  "lib/driverTopUpPackages": typeof lib_driverTopUpPackages;
  "lib/emailOtp": typeof lib_emailOtp;
  "lib/ensureAuthUser": typeof lib_ensureAuthUser;
  "lib/factilizaResponse": typeof lib_factilizaResponse;
  "lib/fetchFactilizaDni": typeof lib_fetchFactilizaDni;
  "lib/fetchFactilizaLicense": typeof lib_fetchFactilizaLicense;
  "lib/fetchVerificaPeDni": typeof lib_fetchVerificaPeDni;
  "lib/fetchVerificaPeLicense": typeof lib_fetchVerificaPeLicense;
  "lib/firstTrips": typeof lib_firstTrips;
  "lib/geoDistance": typeof lib_geoDistance;
  "lib/gmailSmtp": typeof lib_gmailSmtp;
  "lib/googleUserProfile": typeof lib_googleUserProfile;
  "lib/identity": typeof lib_identity;
  "lib/identityServiceErrors": typeof lib_identityServiceErrors;
  "lib/licenseLookupTypes": typeof lib_licenseLookupTypes;
  "lib/liveShare": typeof lib_liveShare;
  "lib/markets": typeof lib_markets;
  "lib/mercadopago": typeof lib_mercadopago;
  "lib/money": typeof lib_money;
  "lib/nightRate": typeof lib_nightRate;
  "lib/offerLimits": typeof lib_offerLimits;
  "lib/offerRadiusOptions": typeof lib_offerRadiusOptions;
  "lib/parsePeruBirthDate": typeof lib_parsePeruBirthDate;
  "lib/personName": typeof lib_personName;
  "lib/pickApiString": typeof lib_pickApiString;
  "lib/pickupLeaveWindow": typeof lib_pickupLeaveWindow;
  "lib/pricing": typeof lib_pricing;
  "lib/promotions": typeof lib_promotions;
  "lib/quoteIdentity": typeof lib_quoteIdentity;
  "lib/quotePdf": typeof lib_quotePdf;
  "lib/regionFilters": typeof lib_regionFilters;
  "lib/reniecDriverQuota": typeof lib_reniecDriverQuota;
  "lib/serviceClosure": typeof lib_serviceClosure;
  "lib/serviceRouteArchive": typeof lib_serviceRouteArchive;
  "lib/serviceStops": typeof lib_serviceStops;
  "lib/statusLabels": typeof lib_statusLabels;
  "lib/tripCallWindow": typeof lib_tripCallWindow;
  "lib/vehicleChecklistPhotos": typeof lib_vehicleChecklistPhotos;
  "lib/walletLedger": typeof lib_walletLedger;
  markets: typeof markets;
  mercadopagoWebhookHttp: typeof mercadopagoWebhookHttp;
  notifications: typeof notifications;
  oauthAppReturnHtml: typeof oauthAppReturnHtml;
  oauthAppReturnHttp: typeof oauthAppReturnHttp;
  oauthHandoff: typeof oauthHandoff;
  payments: typeof payments;
  payouts: typeof payouts;
  promotions: typeof promotions;
  quoteMail: typeof quoteMail;
  ratingTags: typeof ratingTags;
  reniec: typeof reniec;
  savedPlaces: typeof savedPlaces;
  serviceChecklists: typeof serviceChecklists;
  serviceExtensions: typeof serviceExtensions;
  serviceMessages: typeof serviceMessages;
  serviceOffers: typeof serviceOffers;
  serviceRatings: typeof serviceRatings;
  serviceRouteArchives: typeof serviceRouteArchives;
  serviceTracking: typeof serviceTracking;
  services: typeof services;
  support: typeof support;
  tripCalls: typeof tripCalls;
  tripSummary: typeof tripSummary;
  users: typeof users;
  verificape: typeof verificape;
  walletMaintenance: typeof walletMaintenance;
  walletTopUpOrders: typeof walletTopUpOrders;
  walletTopUps: typeof walletTopUps;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
